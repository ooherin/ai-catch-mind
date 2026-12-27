import { TurnOutcome } from '@ai-catch-mind/shared';
import { describe, expect, it } from 'vitest';
import {
  GuessVerdict,
  PhaseName,
  advance,
  applyGuess,
  canDraw,
  createGame,
  currentTurn,
  nextDeadline,
  scoreOf,
  skipTurn,
} from './game';

const T0 = 1_000_000;
const END = T0 + 15_000;
const GRACE_END = END + 2_000;

const newGame = () =>
  createGame(
    ['자전거', '고양이'].map((text, index) => ({
      id: `turn-${index + 1}`,
      word: { text, synonyms: [] },
    })),
    T0,
  );
const say = (text: string) => ({ text, containsText: false });

describe('추측', () => {
  it('맞히면 1점을 얻고 문제가 바로 끝난다', () => {
    const { game, verdict } = applyGuess(
      newGame(),
      'turn-1',
      say('자전거'),
      T0 + 3_000,
    );
    expect(verdict).toBe(GuessVerdict.Correct);
    expect(scoreOf(game)).toBe(1);
    expect(currentTurn(game).outcome).toBe(TurnOutcome.Correct);
    expect(game.phase).toEqual({ name: PhaseName.Result, nextAt: T0 + 5_000 });
  });

  it('틀리면 기록만 남기고 문제를 계속한다', () => {
    const { game, verdict } = applyGuess(
      newGame(),
      'turn-1',
      say('안경'),
      T0 + 3_000,
    );
    expect(verdict).toBe(GuessVerdict.Wrong);
    expect(currentTurn(game).guesses).toEqual(['안경']);
    expect(game.phase).toEqual({ name: PhaseName.Drawing, endsAt: END });
  });

  it('글자가 있으면 정답이어도 무효이고, 틀린 답으로 기록하지 않는다', () => {
    const { game, verdict } = applyGuess(
      newGame(),
      'turn-1',
      { text: '자전거', containsText: true },
      T0 + 3_000,
    );
    expect(verdict).toBe(GuessVerdict.Void);
    expect(scoreOf(game)).toBe(0);
    expect(currentTurn(game).guesses).toEqual([]);
  });

  it('이전 문제의 늦은 추측은 다음 문제에 영향을 주지 않는다', () => {
    const skipped = skipTurn(newGame(), 'turn-1', T0 + 1_000);
    const second = advance(skipped, T0 + 3_000, false);
    const result = applyGuess(second, 'turn-1', say('고양이'), T0 + 3_500);
    expect(result).toEqual({ game: second, verdict: null });
  });

  it('문제가 끝난 뒤 결과를 보여주는 동안의 추측은 버린다', () => {
    const skipped = skipTurn(newGame(), 'turn-1', T0 + 1_000);
    const result = applyGuess(skipped, 'turn-1', say('자전거'), T0 + 1_500);
    expect(result).toEqual({ game: skipped, verdict: null });
  });

  it.each([
    ['15초 직후', GuessVerdict.Correct, END],
    ['대기 2초가 끝나기 직전', GuessVerdict.Correct, GRACE_END - 1],
    ['대기 2초가 끝난 순간', null, GRACE_END],
  ])('%s에 온 정답의 판정은 %s', (_, expected, now) => {
    const { verdict } = applyGuess(newGame(), 'turn-1', say('자전거'), now);
    expect(verdict).toBe(expected);
  });
});

describe('시간', () => {
  it('15초가 되기 직전까지 그릴 수 있다', () => {
    expect(canDraw(newGame(), 'turn-1', END - 1)).toBe(true);
    expect(canDraw(newGame(), 'turn-1', END)).toBe(false);
  });

  it('15초가 지나면 점수 없이 문제가 끝난다', () => {
    const game = newGame();
    expect(advance(game, END - 1, false)).toBe(game);
    const ended = advance(game, END, false);
    expect(currentTurn(ended).outcome).toBe(TurnOutcome.Timeout);
    expect(scoreOf(ended)).toBe(0);
  });

  it('기다리는 응답이 있으면 최대 2초 더 기다린다', () => {
    const game = newGame();
    expect(nextDeadline(game, END, true)).toBe(GRACE_END);
    expect(advance(game, GRACE_END - 1, true)).toBe(game);
    expect(currentTurn(advance(game, GRACE_END, true)).outcome).toBe(
      TurnOutcome.Timeout,
    );
  });

  it('기다리던 응답이 오답으로 끝나면 더 기다리지 않는다', () => {
    const { game } = applyGuess(newGame(), 'turn-1', say('안경'), END + 500);
    expect(currentTurn(advance(game, END + 500, false)).outcome).toBe(
      TurnOutcome.Timeout,
    );
  });

  it('결과를 2초 보여준 뒤 다음 문제에 새로 15초를 준다', () => {
    const result = skipTurn(newGame(), 'turn-1', T0 + 1_000);
    expect(advance(result, T0 + 2_999, false)).toBe(result);
    const next = advance(result, T0 + 3_000, false);
    expect(currentTurn(next).id).toBe('turn-2');
    expect(next.phase).toEqual({
      name: PhaseName.Drawing,
      endsAt: T0 + 18_000,
    });
  });

  it('마지막 문제의 결과까지 보여준 뒤 게임이 끝난다', () => {
    let game = advance(newGame(), END, false);
    game = advance(game, END + 2_000, false);
    game = skipTurn(game, 'turn-2', END + 3_000);
    expect(game.phase.name).toBe(PhaseName.Result);
    game = advance(game, END + 5_000, false);
    expect(game.phase.name).toBe(PhaseName.Ended);
    expect(nextDeadline(game, END + 5_000, false)).toBeNull();
    expect(advance(game, END + 99_000, false)).toBe(game);
  });
});

describe('건너뛰기', () => {
  it('점수 없이 문제를 끝낸다', () => {
    const game = skipTurn(newGame(), 'turn-1', T0 + 1_000);
    expect(currentTurn(game).outcome).toBe(TurnOutcome.Skipped);
    expect(scoreOf(game)).toBe(0);
  });

  it.each([
    ['다른 문제의', 'turn-2', T0 + 1_000],
    ['15초가 끝난 뒤의', 'turn-1', END],
  ])('%s 건너뛰기는 무시한다', (_, turnId, now) => {
    const game = newGame();
    expect(skipTurn(game, turnId, now)).toBe(game);
  });
});
