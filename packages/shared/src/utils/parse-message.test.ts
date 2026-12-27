import { describe, expect, it } from 'vitest';
import { SNAPSHOT_MAX_BASE64_LENGTH } from '../constants';
import {
  ClientMessageType,
  ErrorCode,
  ServerMessageType,
  TurnOutcome,
} from '../messages/type';
import type { ServerMessage } from '../messages/schema';
import { parseClientMessage, parseServerMessage } from './parse-message';

const PNG = 'iVBORw0KGgoAAAANSUhEUg==';

const snapshot = {
  type: ClientMessageType.DrawingSnapshot,
  turnId: 'turn-1',
  seq: 1,
  image: PNG,
};

describe('parseClientMessage', () => {
  it.each([
    { type: ClientMessageType.GameStart },
    snapshot,
    { type: ClientMessageType.TurnSkip, turnId: 'turn-1' },
  ])('올바른 $type 메시지를 받아들인다', (message) => {
    expect(parseClientMessage(JSON.stringify(message))).toEqual(message);
  });

  it.each([
    ['JSON이 아닌 문자열', '{oops'],
    ['객체가 아닌 값', 'null'],
    ['모르는 type', JSON.stringify({ type: 'game.cheat' })],
    [
      '서버만 보낼 수 있는 type',
      JSON.stringify({ type: ServerMessageType.AiThinking }),
    ],
    ['빈 turnId', JSON.stringify({ ...snapshot, turnId: '' })],
    ['0인 seq', JSON.stringify({ ...snapshot, seq: 0 })],
    ['소수인 seq', JSON.stringify({ ...snapshot, seq: 1.5 })],
    [
      'PNG가 아닌 이미지',
      JSON.stringify({ ...snapshot, image: '/9j/4AAQSkZJRg==' }),
    ],
    [
      'base64가 아닌 글자가 섞인 이미지',
      JSON.stringify({ ...snapshot, image: `${PNG}<script>` }),
    ],
    [
      '너무 큰 이미지',
      JSON.stringify({
        ...snapshot,
        image: PNG.replace('==', 'A'.repeat(SNAPSHOT_MAX_BASE64_LENGTH)),
      }),
    ],
  ])('%s은(는) 거른다', (_, raw) => {
    expect(parseClientMessage(raw)).toBeNull();
  });
});

describe('parseServerMessage', () => {
  const messages: ServerMessage[] = [
    { type: ServerMessageType.GameStarted, gameId: 'game-1', totalTurns: 5 },
    {
      type: ServerMessageType.TurnStarted,
      turnId: 'turn-1',
      turnNumber: 1,
      word: '자전거',
      drawingEndsAt: 1_800_000_015_000,
      serverNow: 1_800_000_000_000,
    },
    { type: ServerMessageType.AiThinking, turnId: 'turn-1', seq: 1 },
    {
      type: ServerMessageType.AiGuess,
      turnId: 'turn-1',
      seq: 1,
      guess: '안경',
      monologue: '동그라미가 두 개네.',
      correct: false,
      containsText: false,
    },
    {
      type: ServerMessageType.TurnEnded,
      turnId: 'turn-1',
      outcome: TurnOutcome.Timeout,
      score: 0,
    },
    {
      type: ServerMessageType.GameEnded,
      score: 0,
      turns: [
        { word: '자전거', outcome: TurnOutcome.Timeout, guesses: ['안경'] },
      ],
    },
    {
      type: ServerMessageType.Error,
      code: ErrorCode.InvalidMessage,
      message: '잘못된 메시지예요.',
    },
  ];

  it.each(messages)('올바른 $type 메시지를 받아들인다', (message) => {
    expect(parseServerMessage(JSON.stringify(message))).toEqual(message);
  });

  it('5문제를 넘는 문제 번호는 거른다', () => {
    const message = { ...messages[1], turnNumber: 6 };
    expect(parseServerMessage(JSON.stringify(message))).toBeNull();
  });
});

describe('메시지 종류', () => {
  it('WebSocket으로 오가는 문자열은 바뀌지 않는다', () => {
    expect(Object.values(ClientMessageType)).toEqual([
      'game.start',
      'drawing.snapshot',
      'turn.skip',
    ]);
    expect(Object.values(ServerMessageType)).toEqual([
      'game.started',
      'turn.started',
      'ai.thinking',
      'ai.guess',
      'turn.ended',
      'game.ended',
      'error',
    ]);
  });
});
