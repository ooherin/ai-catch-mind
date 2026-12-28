import {
  ServerMessageType,
  TurnOutcome,
  type ServerMessage,
} from '@ai-catch-mind/shared';
import { describe, expect, it } from 'vitest';
import {
  BrowserEventType,
  CatMood,
  GameStatus,
  INITIAL_GAME_VIEW,
  SpeechType,
  catMoodOf,
  updateGameView,
  type GameEvent,
} from './game-view';

const turnStarted: ServerMessage = {
  type: ServerMessageType.TurnStarted,
  turnId: 'turn-1',
  turnNumber: 1,
  word: '등대',
  drawingEndsAt: 31_000,
  serverNow: 1_000,
};

const aiThinking: ServerMessage = {
  type: ServerMessageType.AiThinking,
  turnId: 'turn-1',
  seq: 1,
};

const correctGuess: ServerMessage = {
  type: ServerMessageType.AiGuess,
  turnId: 'turn-1',
  seq: 1,
  guess: '등대',
  monologue: '불빛이 보여!',
  correct: true,
};

const resultShown: GameEvent = { type: BrowserEventType.ResultShown };

const viewAfter = (...events: GameEvent[]) =>
  [
    { type: BrowserEventType.ConnectStarted },
    { type: ServerMessageType.GameStarted, gameId: 'game', totalTurns: 5 },
    turnStarted,
    ...events,
  ].reduce<typeof INITIAL_GAME_VIEW>(
    (view, event) => updateGameView(view, event as GameEvent),
    INITIAL_GAME_VIEW,
  );

describe('updateGameView', () => {
  it('문제가 시작되면 서버 시각으로 그리는 시간을 계산한다', () => {
    const view = viewAfter();
    expect(view.status).toBe(GameStatus.Playing);
    expect(view.turn).toMatchObject({ word: '등대', drawingMs: 30_000 });
  });

  it('추측이 오면 생각하는 표시를 지우고 고양이가 말한다', () => {
    const view = viewAfter(aiThinking, correctGuess);
    expect(view.thinkingSeq).toBeNull();
    expect(view.speech).toMatchObject({
      type: SpeechType.Guess,
      guess: '등대',
      correct: true,
    });
  });

  it('맞힌 뒤에는 문제가 끝나도 정답 말풍선을 그대로 둔다', () => {
    const view = viewAfter(correctGuess, {
      type: ServerMessageType.TurnEnded,
      turnId: 'turn-1',
      outcome: TurnOutcome.Correct,
      score: 1,
    });
    expect(view.speech).toMatchObject({ guess: '등대', correct: true });
  });

  it('시간이 끝나면 고양이가 정답을 말한다', () => {
    const view = viewAfter({
      type: ServerMessageType.TurnEnded,
      turnId: 'turn-1',
      outcome: TurnOutcome.Timeout,
      score: 0,
    });
    expect(view.speech).toMatchObject({
      type: SpeechType.Line,
      text: expect.stringContaining('등대'),
    });
  });

  it('상황에 맞는 고양이 표정을 고른다', () => {
    const wrongGuess = { ...correctGuess, correct: false };
    expect(catMoodOf(viewAfter())).toBe(CatMood.Hi);
    expect(catMoodOf(viewAfter(aiThinking))).toBe(CatMood.Thinking);
    expect(catMoodOf(viewAfter(correctGuess))).toBe(CatMood.Answer);
    expect(catMoodOf(viewAfter(wrongGuess))).toBe(CatMood.Answer);
    expect(catMoodOf(viewAfter(correctGuess, resultShown))).toBe(CatMood.Happy);
    expect(catMoodOf(viewAfter(wrongGuess, resultShown))).toBe(
      CatMood.Thinking,
    );
  });

  it('끝까지 못 맞혔을 때만 시무룩한 표정을 고른다', () => {
    const turnEnded: GameEvent = {
      type: ServerMessageType.TurnEnded,
      turnId: 'turn-1',
      outcome: TurnOutcome.Timeout,
      score: 0,
    };
    expect(catMoodOf(viewAfter(turnEnded))).toBe(CatMood.Sad);
  });

  it('추측한 뒤에 이어서 그려도 고양이의 말을 바꾸지 않는다', () => {
    const stroke: GameEvent = { type: BrowserEventType.StrokeStarted };
    const view = viewAfter(stroke, correctGuess, stroke);
    expect(view.speech).toMatchObject({ guess: '등대' });
  });

  it('지난 호출의 만료는 새 호출의 표시를 지우지 않는다', () => {
    const expire = (seq: number): GameEvent => ({
      type: BrowserEventType.ThinkingExpired,
      seq,
    });
    expect(viewAfter(aiThinking, expire(2)).thinkingSeq).toBe(1);
    expect(viewAfter(aiThinking, expire(1)).thinkingSeq).toBeNull();
  });

  it('이전 문제의 그리기 종료는 지금 문제를 막지 않는다', () => {
    const view = viewAfter({
      type: BrowserEventType.DrawingEnded,
      turnId: 'turn-0',
    });
    expect(view.turn?.canDraw).toBe(true);
  });

  it('문제가 끝나면 더 그릴 수 없고 점수와 결과를 남긴다', () => {
    const view = viewAfter({
      type: ServerMessageType.TurnEnded,
      turnId: 'turn-1',
      outcome: TurnOutcome.Correct,
      score: 1,
    });
    expect(view.turn?.canDraw).toBe(false);
    expect(view.score).toBe(1);
    expect(view.results).toEqual([
      { word: '등대', outcome: TurnOutcome.Correct },
    ]);
  });

  it('게임이 끝나면 그린 그림과 정답을 앨범으로 묶는다', () => {
    const keep = (drawing: string | null): GameEvent => ({
      type: BrowserEventType.DrawingKept,
      drawing,
    });
    const turns = [
      { word: '등대', outcome: TurnOutcome.Correct, guesses: ['로켓', '등대'] },
      { word: '하프', outcome: TurnOutcome.Skipped, guesses: [] },
    ];
    const view = viewAfter(keep('그림'), keep(null), {
      type: ServerMessageType.GameEnded,
      score: 1,
      turns,
    });
    expect(view.album).toEqual([
      { word: '등대', outcome: TurnOutcome.Correct, drawing: '그림' },
      { word: '하프', outcome: TurnOutcome.Skipped, drawing: null },
    ]);
  });

  it('게임이 끝난 뒤의 연결 종료는 결과 화면을 지우지 않는다', () => {
    const ended = viewAfter(
      { type: ServerMessageType.GameEnded, score: 0, turns: [] },
      { type: BrowserEventType.Disconnected },
    );
    expect(ended.status).toBe(GameStatus.Ended);
    expect(viewAfter({ type: BrowserEventType.Disconnected }).status).toBe(
      GameStatus.Disconnected,
    );
  });
});
