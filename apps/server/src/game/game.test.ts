import { TurnOutcome } from '@ai-catch-mind/shared';
import { describe, expect, it } from 'vitest';
import {
  moveToNextTurnStateIfDue,
  judgeGuess,
  markDrawingReceived,
  markGuessBegun,
  canBeginGuess,
  canDraw,
  createGame,
  currentTurn,
  scoreOf,
  skipTurn,
} from './game';
import { GuessDecisionType, IgnoredReason, TurnStateName } from './game-type';

const T0 = 1_000_000;
const DRAWING_END = T0 + 15_000;
const END = T0 + 18_000;

const newGame = () =>
  createGame(
    ['자전거', '고양이'].map((word, index) => ({
      id: `turn-${index + 1}`,
      word,
    })),
    T0,
  );
const say = (text: string) => ({ text, containsText: false });

describe('추측', () => {
  it('맞히면 1점을 얻고 문제가 바로 끝난다', () => {
    const { game, decision } = judgeGuess(
      newGame(),
      'turn-1',
      say('자전거'),
      T0 + 3_000,
    );
    expect(decision).toEqual({ type: GuessDecisionType.Correct });
    expect(scoreOf(game)).toBe(1);
    expect(currentTurn(game).outcome).toBe(TurnOutcome.Correct);
    expect(game.turnState).toEqual({
      name: TurnStateName.Result,
      endsAt: T0 + 5_000,
    });
  });

  it('틀리면 기록만 남기고 문제를 계속한다', () => {
    const { game, decision } = judgeGuess(
      newGame(),
      'turn-1',
      say('안경'),
      T0 + 3_000,
    );
    expect(decision).toEqual({ type: GuessDecisionType.Wrong });
    expect(currentTurn(game).guesses).toEqual(['안경']);
    expect(game.turnState).toEqual({
      name: TurnStateName.Drawing,
      firstGuessAt: T0 + 8_000,
      drawingEndsAt: DRAWING_END,
      endsAt: END,
    });
  });

  it('글자가 있으면 정답이어도 무효이고, 틀린 답으로 기록하지 않는다', () => {
    const { game, decision } = judgeGuess(
      newGame(),
      'turn-1',
      { text: '자전거', containsText: true },
      T0 + 3_000,
    );
    expect(decision).toEqual({
      type: GuessDecisionType.Ignored,
      reason: IgnoredReason.ContainsText,
    });
    expect(scoreOf(game)).toBe(0);
    expect(currentTurn(game).guesses).toEqual([]);
  });

  it('이전 문제의 늦은 추측은 다음 문제에 영향을 주지 않는다', () => {
    const skipped = skipTurn(newGame(), 'turn-1', T0 + 1_000);
    const second = moveToNextTurnStateIfDue(skipped, T0 + 3_000);
    const result = judgeGuess(second, 'turn-1', say('고양이'), T0 + 3_500);
    expect(result).toEqual({
      game: second,
      decision: {
        type: GuessDecisionType.Ignored,
        reason: IgnoredReason.Timeout,
      },
    });
  });

  it('문제가 끝난 뒤 결과를 보여주는 동안의 추측은 버린다', () => {
    const skipped = skipTurn(newGame(), 'turn-1', T0 + 1_000);
    const result = judgeGuess(skipped, 'turn-1', say('자전거'), T0 + 1_500);
    expect(result).toEqual({
      game: skipped,
      decision: {
        type: GuessDecisionType.Ignored,
        reason: IgnoredReason.Timeout,
      },
    });
  });

  it.each([
    ['15초 직후', { type: GuessDecisionType.Correct }, DRAWING_END],
    ['18초가 되기 직전', { type: GuessDecisionType.Correct }, END - 1],
    [
      '18초가 된 순간',
      { type: GuessDecisionType.Ignored, reason: IgnoredReason.Timeout },
      END,
    ],
  ])('%s에 온 정답의 판정은 %o', (_, expected, now) => {
    const { decision } = judgeGuess(newGame(), 'turn-1', say('자전거'), now);
    expect(decision).toEqual(expected);
  });
});

describe('시간', () => {
  it('15초가 되기 직전까지 그릴 수 있다', () => {
    expect(canDraw(newGame(), 'turn-1', DRAWING_END - 1)).toBe(true);
    expect(canDraw(newGame(), 'turn-1', DRAWING_END)).toBe(false);
  });

  it('8초부터 추측을 시작할 수 있다', () => {
    expect(canBeginGuess(newGame(), 'turn-1', T0 + 7_999)).toBe(false);
    expect(canBeginGuess(newGame(), 'turn-1', T0 + 8_000)).toBe(true);
  });

  it('15초 전과 후에 한 번씩만 추측을 시작할 수 있다', () => {
    const first = markGuessBegun(newGame(), T0 + 8_000);
    expect(canBeginGuess(first, 'turn-1', DRAWING_END - 1)).toBe(false);
    expect(canBeginGuess(first, 'turn-1', DRAWING_END)).toBe(true);
    const last = markGuessBegun(first, DRAWING_END);
    expect(canBeginGuess(last, 'turn-1', DRAWING_END + 1)).toBe(false);
  });

  it('18초가 되기 직전까지 마지막 추측을 시작할 수 있다', () => {
    expect(canBeginGuess(newGame(), 'turn-1', END - 1)).toBe(true);
    expect(canBeginGuess(newGame(), 'turn-1', END)).toBe(false);
  });

  it('18초가 되면 점수 없이 문제가 끝난다', () => {
    const game = newGame();
    expect(moveToNextTurnStateIfDue(game, END - 1)).toBe(game);
    const ended = moveToNextTurnStateIfDue(game, END);
    expect(currentTurn(ended).outcome).toBe(TurnOutcome.Timeout);
    expect(scoreOf(ended)).toBe(0);
  });

  it('15초 뒤에 오답이 와도 18초까지 기다린다', () => {
    const { game } = judgeGuess(
      newGame(),
      'turn-1',
      say('안경'),
      DRAWING_END + 500,
    );
    expect(moveToNextTurnStateIfDue(game, END - 1)).toBe(game);
  });

  it('결과를 2초 보여준 뒤 다음 문제에 새로 15초를 준다', () => {
    const result = skipTurn(newGame(), 'turn-1', T0 + 1_000);
    expect(moveToNextTurnStateIfDue(result, T0 + 2_999)).toBe(result);
    const next = moveToNextTurnStateIfDue(result, T0 + 3_000);
    expect(currentTurn(next).id).toBe('turn-2');
    expect(next.turnState).toEqual({
      name: TurnStateName.Drawing,
      firstGuessAt: T0 + 11_000,
      drawingEndsAt: T0 + 18_000,
      endsAt: T0 + 21_000,
    });
  });

  it('마지막 문제의 결과까지 보여준 뒤 게임이 끝난다', () => {
    let game = moveToNextTurnStateIfDue(newGame(), END);
    game = moveToNextTurnStateIfDue(game, END + 2_000);
    game = skipTurn(game, 'turn-2', END + 3_000);
    expect(game.turnState.name).toBe(TurnStateName.Result);
    game = moveToNextTurnStateIfDue(game, END + 5_000);
    expect(game.turnState.name).toBe(TurnStateName.GameEnded);
    expect(moveToNextTurnStateIfDue(game, END + 99_000)).toBe(game);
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
    ['15초가 끝난 뒤의', 'turn-1', DRAWING_END],
  ])('%s 건너뛰기는 무시한다', (_, turnId, now) => {
    const game = newGame();
    expect(skipTurn(game, turnId, now)).toBe(game);
  });

  it('그림을 그리기 시작한 문제는 건너뛸 수 없다', () => {
    const game = markDrawingReceived(newGame(), 'turn-1');
    expect(skipTurn(game, 'turn-1', T0 + 1_000)).toBe(game);
  });

  it('앞 문제에 그림을 그렸어도 다음 문제는 건너뛸 수 있다', () => {
    const drawn = markDrawingReceived(newGame(), 'turn-1');
    const result = moveToNextTurnStateIfDue(drawn, END);
    const second = moveToNextTurnStateIfDue(result, END + 2_000);
    const skipped = skipTurn(second, 'turn-2', END + 3_000);
    expect(currentTurn(skipped).outcome).toBe(TurnOutcome.Skipped);
  });
});
