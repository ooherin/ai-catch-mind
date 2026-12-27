import type { TurnOutcome } from '@ai-catch-mind/shared';

export interface Turn {
  id: string;
  word: string;
  hasDrawing: boolean;
  hasFirstGuess: boolean;
  hasLastGuess: boolean;
  guesses: string[];
  outcome: TurnOutcome | null;
}

export const TurnStateName = {
  Drawing: 'drawing',
  Result: 'result',
  GameEnded: 'game_ended',
} as const;

export type TurnStateName = (typeof TurnStateName)[keyof typeof TurnStateName];

export type TurnState =
  | {
      name: typeof TurnStateName.Drawing;
      firstGuessAt: number;
      drawingEndsAt: number;
      endsAt: number;
    }
  | { name: typeof TurnStateName.Result; endsAt: number }
  | { name: typeof TurnStateName.GameEnded };

export interface Game {
  turns: Turn[];
  turnIndex: number;
  turnState: TurnState;
}

export interface Guess {
  text: string;
  containsText: boolean;
}

export interface AiGuess extends Guess {
  monologue: string;
}

export const GuessDecisionType = {
  Correct: 'correct',
  Wrong: 'wrong',
  Ignored: 'ignored',
} as const;

export type GuessDecisionType =
  (typeof GuessDecisionType)[keyof typeof GuessDecisionType];

export const IgnoredReason = {
  ContainsText: 'contains_text',
  Timeout: 'timeout',
} as const;

export type IgnoredReason = (typeof IgnoredReason)[keyof typeof IgnoredReason];

export type GuessDecision =
  | { type: typeof GuessDecisionType.Correct }
  | { type: typeof GuessDecisionType.Wrong }
  | { type: typeof GuessDecisionType.Ignored; reason: IgnoredReason };

export interface JudgedGuess {
  game: Game;
  decision: GuessDecision;
}
