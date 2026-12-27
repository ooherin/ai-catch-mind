import {
  AI_ANSWER_EXTRA_MS,
  FIRST_GUESS_DELAY_MS,
  DRAWING_DURATION_MS,
  TURN_RESULT_MS,
  TurnOutcome,
} from '@ai-catch-mind/shared';
import { isCorrectGuess } from './answer';
import {
  TurnStateName,
  GuessDecisionType,
  IgnoredReason,
  type Turn,
  type Game,
  type Guess,
  type JudgedGuess,
  type TurnState,
} from './game-type';

export function currentTurn(game: Game): Turn {
  const turn = game.turns[game.turnIndex];
  if (!turn) throw new Error('현재 문제가 없습니다.');

  return turn;
}

export function scoreOf(game: Game): number {
  return game.turns.filter((turn) => turn.outcome === TurnOutcome.Correct)
    .length;
}

export function canDraw(game: Game, turnId: string, now: number): boolean {
  return (
    game.turnState.name === TurnStateName.Drawing &&
    currentTurn(game).id === turnId &&
    now < game.turnState.drawingEndsAt
  );
}

export function canBeginGuess(
  game: Game,
  turnId: string,
  now: number,
): boolean {
  if (!canAnswer(game, turnId, now) || msUntilFirstGuess(game, now) > 0)
    return false;

  const { hasFirstGuess, hasLastGuess } = currentTurn(game);

  return canDraw(game, turnId, now) ? !hasFirstGuess : !hasLastGuess;
}

export function msUntilFirstGuess(game: Game, now: number): number {
  if (game.turnState.name !== TurnStateName.Drawing) return 0;

  return Math.max(0, game.turnState.firstGuessAt - now);
}

export function createGame(
  turns: { id: string; word: string }[],
  now: number,
): Game {
  if (turns.length === 0) throw new Error('문제가 하나 이상 필요합니다.');

  return {
    turns: turns.map((turn) => ({
      ...turn,
      hasDrawing: false,
      hasFirstGuess: false,
      hasLastGuess: false,
      guesses: [],
      outcome: null,
    })),
    turnIndex: 0,
    turnState: createDrawingState(now),
  };
}

export function markDrawingReceived(game: Game, turnId: string): Game {
  return currentTurn(game).id === turnId
    ? updateTurn(game, { hasDrawing: true })
    : game;
}

export function markGuessBegun(game: Game, now: number): Game {
  return updateTurn(
    game,
    canDraw(game, currentTurn(game).id, now)
      ? { hasFirstGuess: true }
      : { hasLastGuess: true },
  );
}

export function skipTurn(game: Game, turnId: string, now: number): Game {
  const canSkip = canDraw(game, turnId, now) && !currentTurn(game).hasDrawing;

  return canSkip ? endTurn(game, TurnOutcome.Skipped, now) : game;
}

export function judgeGuess(
  game: Game,
  turnId: string,
  guess: Guess,
  now: number,
): JudgedGuess {
  const { word, guesses } = currentTurn(game);

  if (!canAnswer(game, turnId, now))
    return ignoreGuess(game, IgnoredReason.Timeout);
  if (guess.containsText) return ignoreGuess(game, IgnoredReason.ContainsText);

  const gameWithGuess = updateTurn(game, {
    guesses: [...guesses, guess.text],
  });
  if (!isCorrectGuess(word, guess.text))
    return { game: gameWithGuess, decision: { type: GuessDecisionType.Wrong } };

  return {
    game: endTurn(gameWithGuess, TurnOutcome.Correct, now),
    decision: { type: GuessDecisionType.Correct },
  };
}

export function moveToNextTurnStateIfDue(game: Game, now: number): Game {
  const { turnState } = game;
  if (turnState.name === TurnStateName.GameEnded || now < turnState.endsAt)
    return game;

  if (turnState.name === TurnStateName.Drawing)
    return endTurn(game, TurnOutcome.Timeout, now);

  const turnIndex = game.turnIndex + 1;
  return turnIndex < game.turns.length
    ? { ...game, turnIndex, turnState: createDrawingState(now) }
    : { ...game, turnState: { name: TurnStateName.GameEnded } };
}

function canAnswer(game: Game, turnId: string, now: number): boolean {
  return (
    game.turnState.name === TurnStateName.Drawing &&
    currentTurn(game).id === turnId &&
    now < game.turnState.endsAt
  );
}

function ignoreGuess(game: Game, reason: IgnoredReason): JudgedGuess {
  return { game, decision: { type: GuessDecisionType.Ignored, reason } };
}

function createDrawingState(now: number): TurnState {
  const drawingEndsAt = now + DRAWING_DURATION_MS;

  return {
    name: TurnStateName.Drawing,
    firstGuessAt: now + FIRST_GUESS_DELAY_MS,
    drawingEndsAt,
    endsAt: drawingEndsAt + AI_ANSWER_EXTRA_MS,
  };
}

function endTurn(game: Game, outcome: TurnOutcome, now: number): Game {
  return {
    ...updateTurn(game, { outcome }),
    turnState: { name: TurnStateName.Result, endsAt: now + TURN_RESULT_MS },
  };
}

function updateTurn(game: Game, change: Partial<Turn>): Game {
  return {
    ...game,
    turns: game.turns.with(game.turnIndex, { ...currentTurn(game), ...change }),
  };
}
