import type { AiGuess } from '../game/game-type';

export interface GuessRequest {
  image: string;
  guesses: string[];
  signal: AbortSignal;
}

export type RequestGuess = (request: GuessRequest) => Promise<AiGuess | null>;
