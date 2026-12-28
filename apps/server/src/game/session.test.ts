import {
  MAX_GUESSES_PER_TURN,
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

const drawForAWhile = () => vi.advanceTimersByTime(8_000);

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
      drawingEndsAt: Date.now() + 30_000,
      serverNow: Date.now(),
    });
  });

  it('아무것도 하지 않아도 5문제를 지나 175초 뒤에 끝난다', () => {
    vi.advanceTimersByTime(174_999);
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
    drawForAWhile();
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
    drawForAWhile();
    session.beginGuess(turnId(), 1);
    expect(session.canBeginGuess(turnId())).toBe(false);
    session.beginGuess(turnId(), 2);
    expect(
      types().filter((type) => type === ServerMessageType.AiThinking),
    ).toHaveLength(1);
  });

  it('30초 전에 보낸 그림의 정답은 33초 전에 오면 점수가 된다', () => {
    drawForAWhile();
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(24_900);
    expect(types()).not.toContain(ServerMessageType.TurnEnded);
    session.finishGuess(turnId(), 1, say('자전거'));
    expect(sent.at(-1)).toMatchObject({
      outcome: TurnOutcome.Correct,
      score: 1,
    });
  });

  it('응답이 33초까지 오지 않으면 시간 초과로 끝낸다', () => {
    drawForAWhile();
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(25_000);
    expect(sent.at(-1)).toMatchObject({
      outcome: TurnOutcome.Timeout,
      score: 0,
    });
  });

  it.each([
    ['오답', say('안경')],
    ['실패', null],
  ])('30초 뒤에 온 응답이 %s여도 33초에 끝낸다', (_, result) => {
    drawForAWhile();
    session.beginGuess(turnId(), 1);
    vi.advanceTimersByTime(22_500);
    session.finishGuess(turnId(), 1, result);
    vi.advanceTimersByTime(2_499);
    expect(types()).not.toContain(ServerMessageType.TurnEnded);
    vi.advanceTimersByTime(1);
    expect(sent.at(-1)).toMatchObject({ type: ServerMessageType.TurnEnded });
  });

  it('문제마다 정해진 횟수까지만 추측한다', () => {
    for (let seq = 1; seq <= MAX_GUESSES_PER_TURN; seq += 1) {
      session.beginGuess(turnId(), seq);
      session.finishGuess(turnId(), seq, say('안경'));
    }
    expect(session.canBeginGuess(turnId())).toBe(false);
  });

  it('마지막 그림의 추측이 맞으면 점수가 된다', () => {
    vi.advanceTimersByTime(30_500);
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
    drawForAWhile();
    session.beginGuess(first, 1);
    vi.advanceTimersByTime(27_000);
    const second = turnId();
    drawForAWhile();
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

  it('첫 추측 전에도 그림을 보낸 뒤에는 건너뛸 수 없다', () => {
    session.receiveDrawing(turnId());
    session.skip(turnId());
    expect(types()).not.toContain(ServerMessageType.TurnEnded);
  });

  it('AI가 모르겠다고 하면 추측을 알리지 않는다', () => {
    drawForAWhile();
    session.beginGuess(turnId(), 1);
    session.finishGuess(turnId(), 1, null);
    expect(types()).not.toContain(ServerMessageType.AiGuess);
  });

  it('이미 틀린 답을 다시 말하면 알리지 않는다', () => {
    for (const seq of [1, 2]) {
      session.beginGuess(turnId(), seq);
      session.finishGuess(turnId(), seq, say('안경'));
    }
    expect(
      types().filter((type) => type === ServerMessageType.AiGuess),
    ).toHaveLength(1);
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
    drawForAWhile();
    session.beginGuess(turnId(), 1);
    session.finishGuess(turnId(), 1, say('안경'));
    vi.advanceTimersByTime(150_000);
    expect(types()).toContain(ServerMessageType.GameEnded);
    for (const message of sent) {
      expect(serverMessageSchema.safeParse(message).success).toBe(true);
    }
  });
});
