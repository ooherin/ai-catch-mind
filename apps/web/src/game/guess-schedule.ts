import { GUESS_INTERVAL_MS, MAX_GUESSES_PER_TURN } from '@ai-catch-mind/shared';

export function guessTimesFrom(firstMs: number, drawingMs: number): number[] {
  const timesBeforeLast = Array.from(
    { length: MAX_GUESSES_PER_TURN - 1 },
    (_, index) => firstMs + index * GUESS_INTERVAL_MS,
  );

  return [...timesBeforeLast, drawingMs];
}
