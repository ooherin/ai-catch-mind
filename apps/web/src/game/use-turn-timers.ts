import { FIRST_GUESS_MS, PAUSE_BEFORE_GUESS_MS } from '@ai-catch-mind/shared';
import { useEffect, useRef } from 'react';
import { guessTimesFrom } from './guess-schedule';

interface TurnTimerHandlers {
  hasDrawing: () => boolean;
  onGuess: () => void;
  onDrawingEnd: () => void;
}

export function useTurnTimers() {
  const timersRef = useRef<number[]>([]);
  const pauseTimerRef = useRef<number>(undefined);
  const guessAfterPauseRef = useRef<(() => void) | null>(null);

  const stop = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    clearTimeout(pauseTimerRef.current);
    guessAfterPauseRef.current = null;
  };

  useEffect(() => stop, []);

  const start = (
    drawingMs: number,
    { hasDrawing, onGuess, onDrawingEnd }: TurnTimerHandlers,
  ) => {
    stop();
    const startedAt = performance.now();

    const beginGuessing = () => {
      clearTimeout(firstGuessTimer);
      clearTimeout(pauseTimerRef.current);
      guessAfterPauseRef.current = null;

      const elapsedMs = performance.now() - startedAt;
      const guessTimers = guessTimesFrom(elapsedMs, drawingMs).map((guessMs) =>
        window.setTimeout(onGuess, guessMs - elapsedMs),
      );

      timersRef.current = [...timersRef.current, ...guessTimers];
    };

    const firstGuessTimer = window.setTimeout(beginGuessing, FIRST_GUESS_MS);

    timersRef.current = [
      window.setTimeout(onDrawingEnd, drawingMs),
      firstGuessTimer,
    ];

    guessAfterPauseRef.current = () => {
      if (hasDrawing()) beginGuessing();
    };
  };

  const restartPause = () => {
    clearTimeout(pauseTimerRef.current);
    pauseTimerRef.current = window.setTimeout(
      () => guessAfterPauseRef.current?.(),
      PAUSE_BEFORE_GUESS_MS,
    );
  };

  return { start, stop, restartPause };
}
