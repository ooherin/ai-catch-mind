import {
  JUDGE_GRACE_MS,
  TURN_DURATION_MS,
  TURN_RESULT_MS,
  type TurnOutcome,
} from '@ai-catch-mind/shared';
import { isCorrectGuess } from './judge';
import type { Word } from './words';

/**
 * 게임 규칙. 타이머, WebSocket, Claude를 모르는 순수 함수만 둔다.
 * 현재 시각은 항상 인자로 받으며, 규칙에 맞지 않는 입력에는 받은 상태를 그대로 돌려준다.
 */

export interface Turn {
  readonly id: string;
  readonly word: Word;
  readonly guesses: readonly string[];
  /** 아직 끝나지 않은 문제는 null */
  readonly outcome: TurnOutcome | null;
}

type Phase =
  /** 그리는 중. endsAt이 지나면 그릴 수 없고, 남은 응답만 기다린다. */
  | { readonly name: 'drawing'; readonly endsAt: number }
  /** 결과를 보여주는 중 */
  | { readonly name: 'result'; readonly nextAt: number }
  | { readonly name: 'ended' };

export interface Game {
  readonly turns: readonly Turn[];
  readonly turnIndex: number;
  readonly phase: Phase;
}

export interface Guess {
  text: string;
  /** 그림에 글자가 있으면 정답이어도 무효다. */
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
    phase: { name: 'drawing', endsAt: now + TURN_DURATION_MS },
  };
}

export function currentTurn(game: Game): Turn {
  return game.turns[game.turnIndex]!;
}

export function scoreOf(game: Game): number {
  return game.turns.filter((turn) => turn.outcome === 'correct').length;
}

/** 지금 이 문제에 그림을 보내거나 건너뛸 수 있는지 */
export function canDraw(game: Game, turnId: string, now: number): boolean {
  return (
    game.phase.name === 'drawing' &&
    currentTurn(game).id === turnId &&
    now < game.phase.endsAt
  );
}

export function skipTurn(game: Game, turnId: string, now: number): Game {
  return canDraw(game, turnId, now) ? endTurn(game, 'skipped', now) : game;
}

export type GuessVerdict = 'correct' | 'wrong' | 'void';

/** AI의 추측을 판정한다. 이미 지난 문제의 추측이면 verdict가 null이다. */
export function applyGuess(
  game: Game,
  turnId: string,
  guess: Guess,
  now: number,
): { game: Game; verdict: GuessVerdict | null } {
  const turn = currentTurn(game);
  if (
    game.phase.name !== 'drawing' ||
    turn.id !== turnId ||
    now >= game.phase.endsAt + JUDGE_GRACE_MS
  ) {
    return { game, verdict: null };
  }

  // 무효 추측을 기록하면 "이미 틀린 답"으로 남아, 글자를 지운 뒤에도 정답을 맞힐 수 없다.
  if (guess.containsText) return { game, verdict: 'void' };

  const guessed = updateTurn(game, {
    guesses: [...turn.guesses, guess.text],
  });
  return isCorrectGuess(turn.word, guess.text)
    ? { game: endTurn(guessed, 'correct', now), verdict: 'correct' }
    : { game: guessed, verdict: 'wrong' };
}

/**
 * 시간이 흐른 만큼 게임을 한 단계 진행한다.
 * guessPending은 시간 안에 보낸 그림의 응답을 아직 기다리는 중인지를 뜻한다.
 */
export function advance(game: Game, now: number, guessPending: boolean): Game {
  const deadline = nextDeadline(game, now, guessPending);
  if (deadline === null || now < deadline) return game;

  if (game.phase.name === 'drawing') return endTurn(game, 'timeout', now);

  const turnIndex = game.turnIndex + 1;
  return turnIndex < game.turns.length
    ? {
        ...game,
        turnIndex,
        phase: { name: 'drawing', endsAt: now + TURN_DURATION_MS },
      }
    : { ...game, phase: { name: 'ended' } };
}

/** advance를 다시 불러야 하는 시각. 게임이 끝났으면 null이다. */
export function nextDeadline(
  game: Game,
  now: number,
  guessPending: boolean,
): number | null {
  switch (game.phase.name) {
    case 'drawing': {
      const { endsAt } = game.phase;
      return now >= endsAt && guessPending ? endsAt + JUDGE_GRACE_MS : endsAt;
    }
    case 'result':
      return game.phase.nextAt;
    case 'ended':
      return null;
  }
}

function endTurn(game: Game, outcome: TurnOutcome, now: number): Game {
  return {
    ...updateTurn(game, { outcome }),
    phase: { name: 'result', nextAt: now + TURN_RESULT_MS },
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
