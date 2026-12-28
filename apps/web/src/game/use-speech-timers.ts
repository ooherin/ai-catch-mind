import { AI_TIMEOUT_MS } from '@ai-catch-mind/shared';
import { useEffect, type Dispatch } from 'react';
import {
  BrowserEventType,
  SpeechType,
  type GameEvent,
  type GameView,
} from './game-view';

const THINKING_EXPIRE_MS = AI_TIMEOUT_MS + 500;

const RESULT_DELAY_MS = 600;

export function useSpeechTimers(
  { thinkingSeq, speech }: GameView,
  dispatch: Dispatch<GameEvent>,
) {
  useEffect(() => {
    if (thinkingSeq === null) return;

    const timer = setTimeout(
      () =>
        dispatch({ type: BrowserEventType.ThinkingExpired, seq: thinkingSeq }),
      THINKING_EXPIRE_MS,
    );
    return () => clearTimeout(timer);
  }, [thinkingSeq, dispatch]);

  useEffect(() => {
    if (speech.type !== SpeechType.Guess || speech.isResultShown) return;

    const timer = setTimeout(
      () => dispatch({ type: BrowserEventType.ResultShown }),
      RESULT_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [speech, dispatch]);
}
