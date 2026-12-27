import {
  ServerMessageType,
  TurnOutcome,
  serverMessageSchema,
  type ServerMessage,
} from '@ai-catch-mind/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameSession } from './session';

const words = ['자전거', '고양이', '우산', '피자', '기린'].map((text) => ({
  text,
  synonyms: [],
}));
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
  return started.at(-1)!.turnId;
};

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
      endsAt: Date.now() + 15_000,
      serverNow: Date.now(),
    });
  });

  it('아무것도 하지 않아도 5문제를 지나 85초 뒤에 끝난다', () => {
    vi.advanceTimersByTime(84_999);
    expect(types()).not.toContain(ServerMessageType.GameEnded);
    vi.advanceTimersByTime(1);
    expect(sent.at(-1)).toEqual({
      type: ServerMessageType.GameEnded,
      score: 0,
      turns: words.map(({ text }) => ({
        word: text,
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
    vi.advanceTimersByTime(4_000);
    expect(session.beginGuess(first, 1)).toBe(true);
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
    expect(session.beginGuess(turnId(), 1)).toBe(true);
    expect(session.beginGuess(turnId(), 2)).toBe(false);
    session.finishGuess(turnId(), 1, null);
    expect(session.beginGuess(turnId(), 2)).toBe(true);
  });

  it('15초 전에 보낸 그림의 정답은 2초 안에 오면 점수가 된다', () => {
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(16_900);
    expect(types()).not.toContain(ServerMessageType.TurnEnded);
    session.finishGuess(turnId(), 1, say('자전거'));
    expect(sent.at(-1)).toMatchObject({
      outcome: TurnOutcome.Correct,
      score: 1,
    });
  });

  it('응답이 2초 안에 오지 않으면 시간 초과로 끝낸다', () => {
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(17_000);
    expect(sent.at(-1)).toMatchObject({
      outcome: TurnOutcome.Timeout,
      score: 0,
    });
  });

  it.each([
    ['오답', say('안경')],
    ['실패', null],
  ])('15초 뒤 기다리던 응답이 %s이면 바로 끝낸다', (_, result) => {
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(15_500);
    session.finishGuess(turnId(), 1, result);
    expect(sent.at(-1)).toMatchObject({ type: ServerMessageType.TurnEnded });
  });

  it('15초가 끝나면 새 AI 호출을 시작하지 않는다', () => {
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(14_000);
    session.finishGuess(turnId(), 1, null);
    vi.advanceTimersByTime(1_000);
    expect(session.beginGuess(turnId(), 2)).toBe(false);
  });

  it('이전 문제의 늦은 응답은 새 문제의 호출을 건드리지 않는다', () => {
    const first = turnId();
    session.beginGuess(first, 1);
    session.skip(first);
    vi.advanceTimersByTime(2_000);
    const second = turnId();
    session.beginGuess(second, 2);
    const before = sent.length;

    session.finishGuess(first, 1, say('고양이'));

    expect(sent).toHaveLength(before);
    expect(session.beginGuess(second, 3)).toBe(false);
  });

  it('글자가 있는 정답은 알리되 점수로 치지 않는다', () => {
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
    session.beginGuess(turnId(), 1);
    session.finishGuess(turnId(), 1, say('안경'));
    session.skip(turnId());
    vi.advanceTimersByTime(100_000);
    expect(types()).toContain(ServerMessageType.GameEnded);
    for (const message of sent) {
      expect(serverMessageSchema.safeParse(message).success).toBe(true);
    }
  });
});
