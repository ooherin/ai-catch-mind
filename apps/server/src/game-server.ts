import type { Server } from 'node:http';
import {
  ClientMessageType,
  SNAPSHOT_MAX_BASE64_LENGTH,
  WEB_SOCKET_PATH,
  exhaustiveCheck,
  parseClientMessage,
  type ServerMessage,
} from '@ai-catch-mind/shared';
import { WebSocketServer, type WebSocket } from 'ws';
import type { RequestGuess } from './ai/request-guess';
import { startGame, type RunningGame } from './game/start-game';

const MAX_MESSAGE_BYTES = SNAPSHOT_MAX_BASE64_LENGTH * 2;

export function attachGameServer(
  server: Server,
  requestGuess: RequestGuess,
): WebSocketServer {
  const gameServer = new WebSocketServer({
    server,
    path: WEB_SOCKET_PATH,
    maxPayload: MAX_MESSAGE_BYTES,
  });
  gameServer.on('connection', (socket) => playOneGame(socket, requestGuess));

  return gameServer;
}

function playOneGame(socket: WebSocket, requestGuess: RequestGuess): void {
  let game: RunningGame | null = null;
  const send = (message: ServerMessage) => socket.send(JSON.stringify(message));

  socket.on('message', (data) => {
    const message = parseClientMessage(data.toString());
    if (!message) return;

    switch (message.type) {
      case ClientMessageType.GameStart:
        game ??= startGame(send, requestGuess);
        return;
      case ClientMessageType.DrawingSnapshot:
        return game?.receiveSnapshot(message);
      case ClientMessageType.TurnSkip:
        return game?.skip(message.turnId);
      default:
        return exhaustiveCheck(message);
    }
  });
  socket.on('close', () => game?.stop());
  socket.on('error', (error) => console.error('WebSocket 오류', error.message));
}
