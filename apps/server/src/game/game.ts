import {
  JUDGE_GRACE_MS,
  TURN_DURATION_MS,
  TURN_RESULT_MS,
  TurnOutcome,
} from '@ai-catch-mind/shared';
import { isCorrectGuess } from './judge';
import type { Word } from './words';

export interface Turn {
  readonly id: string;
  readonly word: Word;
  readonly guesses: readonly string[];
  readonly outcome: TurnOutcome | null;
}

export const PhaseName = {
  Drawing: 'drawing',
  Result: 'result',
  Ended: 'ended',
} as const;

export type PhaseName = (typeof PhaseName)[keyof typeof PhaseName];

type Phase =
  | { readonly name: typeof PhaseName.Drawing; readonly endsAt: number }
  | { readonly name: typeof PhaseName.Result; readonly nextAt: number }
  | { readonly name: typeof PhaseName.Ended };

export interface Game {
  readonly turns: readonly Turn[];
  readonly turnIndex: number;
  readonly phase: Phase;
}

export interface Guess {
  text: string;
  containsText: boolean;
}

export function createGame(
  turns: readonly { id: string; word: Word }[],
  now: number,
): Game {
  if (turns.length === 0) throw new Error('문제가 하나 이상 필요합니다.');
  return {
    turns: turns.map((turn) => ({ ...turn, guesses: [], outcome: null })),
    turnIndex: 0,
    phase: { name: PhaseName.Drawing, endsAt: now + TURN_DURATION_MS },
  };
}

export function currentTurn(game: Game): Turn {
  return game.turns[game.turnIndex]!;
}

export function scoreOf(game: Game): number {
  return game.turns.filter((turn) => turn.outcome === TurnOutcome.Correct)
    .length;
}

export function canDraw(game: Game, turnId: string, now: number): boolean {
  return (
    game.phase.name === PhaseName.Drawing &&
    currentTurn(game).id === turnId &&
    now < game.phase.endsAt
  );
}

export function skipTurn(game: Game, turnId: string, now: number): Game {
  return canDraw(game, turnId, now)
    ? endTurn(game, TurnOutcome.Skipped, now)
    : game;
}

export const GuessVerdict = {
  Correct: 'correct',
  Wrong: 'wrong',
  Void: 'void',
} as const;

export type GuessVerdict = (typeof GuessVerdict)[keyof typeof GuessVerdict];

export function applyGuess(
  game: Game,
  turnId: string,
  guess: Guess,
  now: number,
): { game: Game; verdict: GuessVerdict | null } {
  const turn = currentTurn(game);
  if (
    game.phase.name !== PhaseName.Drawing ||
    turn.id !== turnId ||
    now >= game.phase.endsAt + JUDGE_GRACE_MS
  ) {
    return { game, verdict: null };
  }

  if (guess.containsText) return { game, verdict: GuessVerdict.Void };

  const guessed = updateTurn(game, {
    guesses: [...turn.guesses, guess.text],
  });
  return isCorrectGuess(turn.word, guess.text)
    ? {
        game: endTurn(guessed, TurnOutcome.Correct, now),
        verdict: GuessVerdict.Correct,
      }
    : { game: guessed, verdict: GuessVerdict.Wrong };
}

export function advance(game: Game, now: number, guessPending: boolean): Game {
  const deadline = nextDeadline(game, now, guessPending);
  if (deadline === null || now < deadline) return game;

  if (game.phase.name === PhaseName.Drawing)
    return endTurn(game, TurnOutcome.Timeout, now);

  const turnIndex = game.turnIndex + 1;
  return turnIndex < game.turns.length
    ? {
        ...game,
        turnIndex,
        phase: { name: PhaseName.Drawing, endsAt: now + TURN_DURATION_MS },
      }
    : { ...game, phase: { name: PhaseName.Ended } };
}

export function nextDeadline(
  game: Game,
  now: number,
  guessPending: boolean,
): number | null {
  switch (game.phase.name) {
    case PhaseName.Drawing: {
      const { endsAt } = game.phase;
      return now >= endsAt && guessPending ? endsAt + JUDGE_GRACE_MS : endsAt;
    }
    case PhaseName.Result:
      return game.phase.nextAt;
    case PhaseName.Ended:
      return null;
  }
}

function endTurn(game: Game, outcome: TurnOutcome, now: number): Game {
  return {
    ...updateTurn(game, { outcome }),
    phase: { name: PhaseName.Result, nextAt: now + TURN_RESULT_MS },
  };
}

function updateTurn(game: Game, change: Partial<Turn>): Game {
  return {
    ...game,
    turns: game.turns.map((turn, index) =>
      index === game.turnIndex ? { ...turn, ...change } : turn,
    ),
  };
}
