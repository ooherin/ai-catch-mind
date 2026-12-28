import { ServerMessageType, type ServerMessage } from '@ai-catch-mind/shared';
import { GuessRunner, type Snapshot } from '../ai/guess-runner';
import type { RequestGuess } from '../ai/request-guess';
import { GameSession } from './session';

export interface RunningGame {
  receiveSnapshot: (snapshot: Snapshot) => void;
  skip: (turnId: string) => void;
  stop: () => void;
}

export function startGame(
  send: (message: ServerMessage) => void,
  requestGuess: RequestGuess,
  words?: string[],
): RunningGame {
  const session = new GameSession((message) => {
    send(message);
    if (message.type === ServerMessageType.TurnEnded) runner.cancel();
  }, words);
  const runner = new GuessRunner(session, requestGuess);

  return {
    receiveSnapshot: (snapshot) => runner.receive(snapshot),
    skip: (turnId) => session.skip(turnId),
    stop: () => {
      session.stop();
      runner.cancel();
    },
  };
}
