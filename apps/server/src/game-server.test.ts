import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import {
  FIRST_GUESS_DELAY_MS,
  ClientMessageType,
  ServerMessageType,
  WEB_SOCKET_PATH,
  parseServerMessage,
  type ClientMessage,
  type ServerMessage,
} from '@ai-catch-mind/shared';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';
import type { RequestGuess } from './ai/request-guess';
import { createApp } from './app';
import { attachGameServer } from './game-server';

const cleanups: (() => unknown)[] = [];

const skipToFirstGuess = () =>
  vi.setSystemTime(Date.now() + FIRST_GUESS_DELAY_MS);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
});

afterEach(async () => {
  vi.useRealTimers();
  for (const cleanup of cleanups.splice(0)) await cleanup();
});

async function connect(requestGuess: RequestGuess) {
  const server = createApp().listen(0);
  await once(server, 'listening');
  attachGameServer(server, requestGuess);
  const { port } = server.address() as AddressInfo;
  const socket = new WebSocket(`ws://localhost:${port}${WEB_SOCKET_PATH}`);
  const received: ServerMessage[] = [];
  socket.on('message', (data) => {
    const message = parseServerMessage(data.toString());
    if (message) received.push(message);
  });
  cleanups.push(() => {
    socket.terminate();
    server.close();
  });
  await once(socket, 'open');

  return {
    socket,
    received,
    send: (message: ClientMessage) => socket.send(JSON.stringify(message)),
    waitFor: <T extends ServerMessage['type']>(type: T) =>
      vi.waitFor(() => {
        const message = received.find(
          (candidate): candidate is Extract<ServerMessage, { type: T }> =>
            candidate.type === type,
        );
        if (!message) throw new Error(`${type} 메시지가 없습니다.`);

        return message;
      }),
  };
}

const answerWrong: RequestGuess = async () => ({
  text: '없는 단어',
  monologue: '음...',
  containsText: false,
});

it('그림을 보내면 AI의 추측이 돌아온다', async () => {
  const { send, waitFor } = await connect(answerWrong);
  send({ type: ClientMessageType.GameStart });
  const started = await waitFor(ServerMessageType.TurnStarted);
  skipToFirstGuess();
  send({
    type: ClientMessageType.DrawingSnapshot,
    turnId: started.turnId,
    seq: 1,
    image: 'iVBORw0KGgo=',
  });

  expect(await waitFor(ServerMessageType.AiGuess)).toMatchObject({
    guess: '없는 단어',
    correct: false,
  });
});

it('잘못된 메시지와 두 번째 게임 시작은 무시한다', async () => {
  const { socket, received, send, waitFor } = await connect(answerWrong);
  socket.send('잘못된 메시지');
  send({ type: ClientMessageType.GameStart });
  send({ type: ClientMessageType.GameStart });
  const started = await waitFor(ServerMessageType.TurnStarted);
  send({ type: ClientMessageType.TurnSkip, turnId: started.turnId });
  await waitFor(ServerMessageType.TurnEnded);

  expect(received.map(({ type }) => type)).toEqual([
    ServerMessageType.GameStarted,
    ServerMessageType.TurnStarted,
    ServerMessageType.TurnEnded,
  ]);
});

it('연결이 끊기면 진행 중인 AI 호출을 취소한다', async () => {
  const signals: AbortSignal[] = [];
  const { socket, send, waitFor } = await connect(({ signal }) => {
    signals.push(signal);

    return new Promise(() => {});
  });
  send({ type: ClientMessageType.GameStart });
  const started = await waitFor(ServerMessageType.TurnStarted);
  skipToFirstGuess();
  send({
    type: ClientMessageType.DrawingSnapshot,
    turnId: started.turnId,
    seq: 1,
    image: 'iVBORw0KGgo=',
  });
  await waitFor(ServerMessageType.AiThinking);
  socket.close();

  await vi.waitFor(() => expect(signals[0]?.aborted).toBe(true));
});
