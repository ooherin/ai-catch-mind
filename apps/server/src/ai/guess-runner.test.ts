import {
  FIRST_GUESS_DELAY_MS,
  AI_TIMEOUT_MS,
  DRAWING_DURATION_MS,
  ServerMessageType,
  type ServerMessage,
} from '@ai-catch-mind/shared';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { AiGuess } from '../game/game-type';
import { startGame, type RunningGame } from '../game/start-game';
import type { GuessRequest } from './request-guess';

interface PendingRequest extends GuessRequest {
  answer: (text: string) => Promise<void>;
}

const words = ['자전거', '고양이', '기린', '문어', '로켓'];

let sent: ServerMessage[];
let requests: PendingRequest[];
let game: RunningGame;

const requestGuess = (request: GuessRequest) =>
  new Promise<AiGuess>((resolve, reject) => {
    request.signal.addEventListener('abort', () => reject(new Error('취소')));
    requests.push({
      ...request,
      answer: async (text) => {
        resolve({ text, monologue: '음...', containsText: false });
        await vi.advanceTimersByTimeAsync(0);
      },
    });
  });

const turnId = () => {
  const started = sent.findLast(
    (message) => message.type === ServerMessageType.TurnStarted,
  );
  if (!started) throw new Error('시작한 문제가 없습니다.');

  return started.turnId;
};

const draw = (seq: number) =>
  game.receiveSnapshot({ turnId: turnId(), seq, image: `그림 ${seq}` });

const requestAt = (index: number) => {
  const request = requests[index];
  if (!request) throw new Error(`${index + 1}번째 요청이 없습니다.`);

  return request;
};

const waitUntilFirstGuess = () =>
  vi.advanceTimersByTimeAsync(FIRST_GUESS_DELAY_MS);

const waitUntilDrawingEnds = () =>
  vi.advanceTimersByTimeAsync(DRAWING_DURATION_MS - FIRST_GUESS_DELAY_MS);

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  sent = [];
  requests = [];
  game = startGame((message) => sent.push(message), requestGuess, words);
});

afterEach(() => {
  game.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('8초 전에 온 그림은 최신 1장만 8초가 되면 보낸다', async () => {
  draw(1);
  await vi.advanceTimersByTimeAsync(FIRST_GUESS_DELAY_MS - 1);
  draw(2);
  expect(requests).toHaveLength(0);

  await vi.advanceTimersByTimeAsync(1);
  expect(requests.map(({ image }) => image)).toEqual(['그림 2']);
});

it('그림이 더 와도 8초와 15초에 한 번씩만 보낸다', async () => {
  await waitUntilFirstGuess();
  draw(1);
  await requestAt(0).answer('안경');
  draw(2);
  await waitUntilDrawingEnds();
  draw(3);
  await requestAt(1).answer('안경');
  draw(4);

  expect(requests.map(({ image }) => image)).toEqual(['그림 1', '그림 3']);
});

it('첫 응답이 늦으면 마지막 그림은 응답이 온 뒤에 보낸다', async () => {
  await vi.advanceTimersByTimeAsync(DRAWING_DURATION_MS - 1_000);
  draw(1);
  await vi.advanceTimersByTimeAsync(1_000);
  draw(2);
  expect(requests).toHaveLength(1);

  await requestAt(0).answer('안경');

  expect(requestAt(1).image).toBe('그림 2');
});

it('이미 틀린 추측을 다음 요청에 함께 보낸다', async () => {
  await waitUntilFirstGuess();
  draw(1);
  await requestAt(0).answer('안경');
  await waitUntilDrawingEnds();
  draw(2);

  expect(requestAt(1).guesses).toEqual(['안경']);
});

it('4초 넘게 응답이 없으면 취소하고 마지막 추측은 그대로 한다', async () => {
  await waitUntilFirstGuess();
  draw(1);
  await vi.advanceTimersByTimeAsync(AI_TIMEOUT_MS);
  expect(requestAt(0).signal.aborted).toBe(true);
  expect(console.error).toHaveBeenCalledOnce();

  await vi.advanceTimersByTimeAsync(3_000);
  draw(2);

  expect(requestAt(1).image).toBe('그림 2');
});

it('정답이면 기다리던 그림을 버린다', async () => {
  await waitUntilFirstGuess();
  draw(1);
  draw(2);
  await requestAt(0).answer('자전거');
  await vi.advanceTimersByTimeAsync(2_000);

  expect(requests).toHaveLength(1);
  expect(sent.at(-1)).toMatchObject({ word: '고양이' });
});

it('문제가 끝나면 진행 중인 호출을 취소하고 다음 문제를 바로 추측할 수 있다', async () => {
  await vi.advanceTimersByTimeAsync(14_900);
  draw(1);
  await vi.advanceTimersByTimeAsync(3_100);
  expect(requestAt(0).signal.aborted).toBe(true);
  await vi.advanceTimersByTimeAsync(2_000);
  await waitUntilFirstGuess();
  draw(2);

  expect(requestAt(1).image).toBe('그림 2');
  expect(console.error).not.toHaveBeenCalled();
});

it('게임을 멈추면 진행 중인 호출을 취소한다', async () => {
  await waitUntilFirstGuess();
  draw(1);
  game.stop();

  expect(requestAt(0).signal.aborted).toBe(true);
});
