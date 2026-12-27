/** 브라우저가 서버에 보내는 메시지의 종류 */
export enum ClientMessageType {
  GameStart = 'game.start',
  DrawingSnapshot = 'drawing.snapshot',
  TurnSkip = 'turn.skip',
}

/** 서버가 브라우저에 보내는 메시지의 종류 */
export enum ServerMessageType {
  GameStarted = 'game.started',
  TurnStarted = 'turn.started',
  AiThinking = 'ai.thinking',
  AiGuess = 'ai.guess',
  TurnEnded = 'turn.ended',
  GameEnded = 'game.ended',
  Error = 'error',
}

/** 문제가 끝난 이유 */
export enum TurnOutcome {
  Correct = 'correct',
  Timeout = 'timeout',
  Skipped = 'skipped',
}

/** 서버가 알리는 오류의 종류 */
export enum ErrorCode {
  InvalidMessage = 'invalid_message',
  AiUnavailable = 'ai_unavailable',
  Internal = 'internal',
}
