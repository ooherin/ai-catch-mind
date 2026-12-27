export const ClientMessageType = {
  GameStart: 'game.start',
  DrawingSnapshot: 'drawing.snapshot',
  TurnSkip: 'turn.skip',
} as const;

export type ClientMessageType =
  (typeof ClientMessageType)[keyof typeof ClientMessageType];

export const ServerMessageType = {
  GameStarted: 'game.started',
  TurnStarted: 'turn.started',
  AiThinking: 'ai.thinking',
  AiGuess: 'ai.guess',
  TurnEnded: 'turn.ended',
  GameEnded: 'game.ended',
  Error: 'error',
} as const;

export type ServerMessageType =
  (typeof ServerMessageType)[keyof typeof ServerMessageType];

export const TurnOutcome = {
  Correct: 'correct',
  Timeout: 'timeout',
  Skipped: 'skipped',
} as const;

export type TurnOutcome = (typeof TurnOutcome)[keyof typeof TurnOutcome];

export const ErrorCode = {
  InvalidMessage: 'invalid_message',
  AiUnavailable: 'ai_unavailable',
  Internal: 'internal',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
