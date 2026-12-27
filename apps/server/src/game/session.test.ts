import {
  AI_SILENT_MS,
  ServerMessageType,
  TurnOutcome,
  serverMessageSchema,
  type ServerMessage,
} from '@ai-catch-mind/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameSession } from './session';

const words = ['자전거', '고양이', '우산', '피자', '기린'];
const say = (text: string) => ({
  text,
  monologue: '음, 뭘까?',
  containsText: false,
});

let sent: ServerMessage[];
let session: GameSession;

const types = () => sent.map((message) => message.type);
const turnId = () => {
  const started = sent.filter(
    (message) => message.type === ServerMessageType.TurnStarted,
  );
  const last = started.at(-1);
  if (!last) throw new Error('시작한 문제가 없습니다.');

  return last.turnId;
};

const waitUntilAiSpeaks = () => vi.advanceTimersByTime(AI_SILENT_MS);

beforeEach(() => {
  vi.useFakeTimers();
  sent = [];
  session = new GameSession((message) => sent.push(message), words);
});

afterEach(() => {
  session.stop();
  vi.useRealTimers();
});

describe('GameSession', () => {
  it('시작하면 첫 문제와 끝나는 시각을 알린다', () => {
    expect(types()).toEqual([
      ServerMessageType.GameStarted,
      ServerMessageType.TurnStarted,
    ]);
    expect(sent[1]).toMatchObject({
      turnNumber: 1,
      word: '자전거',
      drawingEndsAt: Date.now() + 15_000,
      serverNow: Date.now(),
    });
  });

  it('아무것도 하지 않아도 5문제를 지나 100초 뒤에 끝난다', () => {
    vi.advanceTimersByTime(99_999);
    expect(types()).not.toContain(ServerMessageType.GameEnded);
    vi.advanceTimersByTime(1);
    expect(sent.at(-1)).toEqual({
      type: ServerMessageType.GameEnded,
      score: 0,
      turns: words.map((word) => ({
        word,
        outcome: TurnOutcome.Timeout,
        guesses: [],
      })),
    });
    expect(
      types().filter((type) => type === ServerMessageType.TurnStarted),
    ).toHaveLength(5);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('정답이면 추측, 결과, 다음 문제 순서로 알린다', () => {
    const first = turnId();
    waitUntilAiSpeaks();
    session.beginGuess(first, 1);
    vi.advanceTimersByTime(1_000);
    session.finishGuess(first, 1, say('자전거'));
    vi.advanceTimersByTime(2_000);

    expect(types().slice(2)).toEqual([
      ServerMessageType.AiThinking,
      ServerMessageType.AiGuess,
      ServerMessageType.TurnEnded,
      ServerMessageType.TurnStarted,
    ]);
    expect(sent[3]).toMatchObject({ guess: '자전거', correct: true });
    expect(sent[4]).toMatchObject({ outcome: TurnOutcome.Correct, score: 1 });
    expect(sent[5]).toMatchObject({ turnNumber: 2, word: '고양이' });
  });

  it('AI 호출은 동시에 하나만 허용한다', () => {
    waitUntilAiSpeaks();
    session.beginGuess(turnId(), 1);
    expect(session.canBeginGuess(turnId())).toBe(false);
    session.beginGuess(turnId(), 2);
    expect(
      types().filter((type) => type === ServerMessageType.AiThinking),
    ).toHaveLength(1);
    session.finishGuess(turnId(), 1, null);
    expect(session.canBeginGuess(turnId())).toBe(true);
  });

  it('15초 전에 보낸 그림의 정답은 18초 전에 오면 점수가 된다', () => {
    waitUntilAiSpeaks();
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(10_900);
    expect(types()).not.toContain(ServerMessageType.TurnEnded);
    session.finishGuess(turnId(), 1, say('자전거'));
    expect(sent.at(-1)).toMatchObject({
      outcome: TurnOutcome.Correct,
      score: 1,
    });
  });

  it('응답이 18초까지 오지 않으면 시간 초과로 끝낸다', () => {
    waitUntilAiSpeaks();
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(11_000);
    expect(sent.at(-1)).toMatchObject({
      outcome: TurnOutcome.Timeout,
      score: 0,
    });
  });

  it.each([
    ['오답', say('안경')],
    ['실패', null],
  ])('15초 뒤에 온 응답이 %s여도 18초에 끝낸다', (_, result) => {
    waitUntilAiSpeaks();
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(8_500);
    session.finishGuess(turnId(), 1, result);
    vi.advanceTimersByTime(2_499);
    expect(types()).not.toContain(ServerMessageType.TurnEnded);
    vi.advanceTimersByTime(1);
    expect(sent.at(-1)).toMatchObject({ type: ServerMessageType.TurnEnded });
  });

  it('15초가 끝나면 마지막 그림으로 한 번만 더 추측한다', () => {
    waitUntilAiSpeaks();
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(8_500);
    session.finishGuess(turnId(), 1, say('안경'));
    expect(session.canBeginGuess(turnId())).toBe(true);
    session.beginGuess(turnId(), 2);
    vi.advanceTimersByTime(1_000);
    session.finishGuess(turnId(), 2, say('안경'));
    expect(session.canBeginGuess(turnId())).toBe(false);
  });

  it('마지막 그림의 추측이 맞으면 점수가 된다', () => {
    vi.advanceTimersByTime(15_500);
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(2_000);
    session.finishGuess(turnId(), 1, say('자전거'));
    expect(sent.at(-1)).toMatchObject({
      outcome: TurnOutcome.Correct,
      score: 1,
    });
  });

  it('이전 문제의 늦은 응답은 새 문제의 호출을 건드리지 않는다', () => {
    const first = turnId();
    waitUntilAiSpeaks();
    session.beginGuess(first, 1);
    vi.advanceTimersByTime(13_000);
    const second = turnId();
    waitUntilAiSpeaks();
    session.beginGuess(second, 2);
    const before = sent.length;

    session.finishGuess(first, 1, say('고양이'));

    expect(sent).toHaveLength(before);
    expect(session.canBeginGuess(second)).toBe(false);
  });

  it('그림을 보내기 전에는 건너뛸 수 있다', () => {
    session.skip(turnId());
    expect(sent.at(-1)).toMatchObject({
      type: ServerMessageType.TurnEnded,
      outcome: TurnOutcome.Skipped,
    });
  });

  it('AI가 조용한 동안에도 그림을 보낸 뒤에는 건너뛸 수 없다', () => {
    session.receiveDrawing(turnId());
    session.skip(turnId());
    expect(types()).not.toContain(ServerMessageType.TurnEnded);
  });

  it('AI가 모르겠다고 하면 추측을 알리지 않는다', () => {
    waitUntilAiSpeaks();
    session.beginGuess(turnId(), 1);
    session.finishGuess(turnId(), 1, null);
    expect(types()).not.toContain(ServerMessageType.AiGuess);
    expect(session.canBeginGuess(turnId())).toBe(true);
  });

  it('글자가 있는 정답은 알리되 점수로 치지 않는다', () => {
    waitUntilAiSpeaks();
    session.beginGuess(turnId(), 1);
    session.finishGuess(turnId(), 1, { ...say('자전거'), containsText: true });
    expect(sent.at(-1)).toMatchObject({
      type: ServerMessageType.AiGuess,
      correct: false,
      containsText: true,
    });
  });

  it('멈추면 더는 메시지를 보내지 않는다', () => {
    session.stop();
    const before = sent.length;
    vi.advanceTimersByTime(100_000);
    expect(sent).toHaveLength(before);
  });

  it('보내는 메시지는 모두 공유 스키마에 맞는다', () => {
    session.skip(turnId());
    vi.advanceTimersByTime(2_000);
    waitUntilAiSpeaks();
    session.beginGuess(turnId(), 1);
    session.finishGuess(turnId(), 1, say('안경'));
    vi.advanceTimersByTime(100_000);
    expect(types()).toContain(ServerMessageType.GameEnded);
    for (const message of sent) {
      expect(serverMessageSchema.safeParse(message).success).toBe(true);
    }
  });
});
