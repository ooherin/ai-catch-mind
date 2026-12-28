import {
  ServerMessageType,
  TURNS_PER_GAME,
  TurnOutcome,
  exhaustiveCheck,
  type ServerMessage,
} from '@ai-catch-mind/shared';

export const GameStatus = {
  Ready: 'ready',
  Connecting: 'connecting',
  Playing: 'playing',
  Ended: 'ended',
  Disconnected: 'disconnected',
} as const;

export type GameStatus = (typeof GameStatus)[keyof typeof GameStatus];

export const CatMood = {
  Hi: 'hi',
  Thinking: 'thinking',
  Answer: 'answer',
  Happy: 'happy',
  Sad: 'sad',
} as const;

export type CatMood = (typeof CatMood)[keyof typeof CatMood];

export const SpeechType = {
  Line: 'line',
  Guess: 'guess',
} as const;

export type SpeechType = (typeof SpeechType)[keyof typeof SpeechType];

export type Speech =
  | { type: typeof SpeechType.Line; text: string; mood: CatMood }
  | {
      type: typeof SpeechType.Guess;
      guess: string;
      monologue: string;
      correct: boolean;
      isResultShown: boolean;
    };

export const BrowserEventType = {
  ConnectStarted: 'browser.connect_started',
  Disconnected: 'browser.disconnected',
  StrokeStarted: 'browser.stroke_started',
  DrawingEnded: 'browser.drawing_ended',
  DrawingKept: 'browser.drawing_kept',
  ThinkingExpired: 'browser.thinking_expired',
  ResultShown: 'browser.result_shown',
} as const;

export type BrowserEventType =
  (typeof BrowserEventType)[keyof typeof BrowserEventType];

export type GameEvent =
  | ServerMessage
  | { type: typeof BrowserEventType.ConnectStarted }
  | { type: typeof BrowserEventType.Disconnected }
  | { type: typeof BrowserEventType.StrokeStarted }
  | { type: typeof BrowserEventType.DrawingEnded; turnId: string }
  | { type: typeof BrowserEventType.DrawingKept; drawing: string | null }
  | { type: typeof BrowserEventType.ThinkingExpired; seq: number }
  | { type: typeof BrowserEventType.ResultShown };

export interface TurnView {
  id: string;
  number: number;
  word: string;
  drawingMs: number;
  canDraw: boolean;
  hasDrawing: boolean;
}

export interface TurnResult {
  word: string;
  outcome: TurnOutcome;
}

export interface AlbumItem extends TurnResult {
  drawing: string | null;
}

export interface GameView {
  status: GameStatus;
  totalTurns: number;
  turn: TurnView | null;
  score: number;
  results: TurnResult[];
  drawings: (string | null)[];
  album: AlbumItem[];
  speech: Speech;
  thinkingSeq: number | null;
}

export const OUTCOME_TEXT: Record<TurnOutcome, string> = {
  [TurnOutcome.Correct]: '정답',
  [TurnOutcome.Timeout]: '시간 초과',
  [TurnOutcome.Skipped]: '건너뜀',
};

export const INITIAL_GAME_VIEW: GameView = {
  status: GameStatus.Ready,
  totalTurns: TURNS_PER_GAME,
  turn: null,
  score: 0,
  results: [],
  drawings: [],
  album: [],
  speech: {
    type: SpeechType.Line,
    text: '안녕! 그림을 보여 주면 내가 맞혀 보겠다냥!',
    mood: CatMood.Hi,
  },
  thinkingSeq: null,
};

export function updateGameView(view: GameView, event: GameEvent): GameView {
  switch (event.type) {
    case BrowserEventType.ConnectStarted:
      return { ...INITIAL_GAME_VIEW, status: GameStatus.Connecting };
    case BrowserEventType.Disconnected:
      return view.status === GameStatus.Ended
        ? view
        : {
            ...view,
            status: GameStatus.Disconnected,
            turn: null,
            thinkingSeq: null,
            speech: say(
              '앗, 연결이 끊겼다냥... 다시 불러 달라냥.',
              CatMood.Thinking,
            ),
          };
    case BrowserEventType.StrokeStarted:
      return startStrokeView(view);
    case BrowserEventType.DrawingEnded:
      return view.turn?.id === event.turnId
        ? updateTurnView(view, { canDraw: false })
        : view;
    case BrowserEventType.DrawingKept:
      return { ...view, drawings: [...view.drawings, event.drawing] };
    case BrowserEventType.ThinkingExpired:
      return view.thinkingSeq === event.seq
        ? { ...view, thinkingSeq: null }
        : view;
    case BrowserEventType.ResultShown:
      return view.speech.type === SpeechType.Guess
        ? { ...view, speech: { ...view.speech, isResultShown: true } }
        : view;
    case ServerMessageType.GameStarted:
      return {
        ...view,
        status: GameStatus.Playing,
        totalTurns: event.totalTurns,
      };
    case ServerMessageType.TurnStarted:
      return {
        ...view,
        thinkingSeq: null,
        speech: say(
          `${event.turnNumber}번 문제다냥! 뭘 그려 줄 거냥?`,
          CatMood.Hi,
        ),
        turn: {
          id: event.turnId,
          number: event.turnNumber,
          word: event.word,
          drawingMs: event.drawingEndsAt - event.serverNow,
          canDraw: true,
          hasDrawing: false,
        },
      };
    case ServerMessageType.AiThinking:
      return { ...view, thinkingSeq: event.seq };
    case ServerMessageType.AiGuess:
      return {
        ...view,
        thinkingSeq: null,
        speech: {
          type: SpeechType.Guess,
          guess: event.guess,
          monologue: event.monologue,
          correct: event.correct,
          isResultShown: false,
        },
      };
    case ServerMessageType.TurnEnded:
      return endTurnView(view, event.outcome, event.score);
    case ServerMessageType.GameEnded:
      return {
        ...view,
        status: GameStatus.Ended,
        turn: null,
        score: event.score,
        speech: speechAfterGame(event.score),
        album: event.turns.map(({ word, outcome }, index) => ({
          word,
          outcome,
          drawing: view.drawings[index] ?? null,
        })),
      };
    case ServerMessageType.Error:
      return { ...view, speech: say(event.message, CatMood.Thinking) };
    default:
      return exhaustiveCheck(event);
  }
}

export function catMoodOf({ thinkingSeq, speech }: GameView): CatMood {
  if (thinkingSeq !== null) return CatMood.Thinking;
  if (speech.type === SpeechType.Line) return speech.mood;
  if (!speech.isResultShown) return CatMood.Answer;

  return speech.correct ? CatMood.Happy : CatMood.Thinking;
}

function say(text: string, mood: CatMood): Speech {
  return { type: SpeechType.Line, text, mood };
}

function startStrokeView(view: GameView): GameView {
  if (!view.turn || view.turn.hasDrawing) return view;

  return {
    ...updateTurnView(view, { hasDrawing: true }),
    speech: say('오, 뭘 그리는 거냥? 두근두근!', CatMood.Thinking),
  };
}

function speechAfterGame(score: number): Speech {
  return score > 0
    ? say('재미있었다냥! 한 판 더 하자냥!', CatMood.Happy)
    : say('하나도 못 맞혔다냥... 한 판만 더 하자냥!', CatMood.Sad);
}

function speechAfterTurn(view: GameView, outcome: TurnOutcome): Speech {
  switch (outcome) {
    case TurnOutcome.Correct:
      return view.speech;
    case TurnOutcome.Timeout:
      return say(
        `시간이 다 됐다냥... 정답은 '${view.turn?.word}'였냥?`,
        CatMood.Sad,
      );
    case TurnOutcome.Skipped:
      return say('괜찮다냥! 다음 문제로 가자냥!', CatMood.Hi);
    default:
      return exhaustiveCheck(outcome);
  }
}

function endTurnView(
  view: GameView,
  outcome: TurnOutcome,
  score: number,
): GameView {
  if (!view.turn) return view;

  return {
    ...updateTurnView(view, { canDraw: false }),
    score,
    thinkingSeq: null,
    results: [...view.results, { word: view.turn.word, outcome }],
    speech: speechAfterTurn(view, outcome),
  };
}

function updateTurnView(view: GameView, change: Partial<TurnView>): GameView {
  return view.turn ? { ...view, turn: { ...view.turn, ...change } } : view;
}
