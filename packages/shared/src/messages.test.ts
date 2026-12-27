import { describe, expect, it } from 'vitest';
import { SNAPSHOT_MAX_BASE64_LENGTH } from './constants';
import {
  parseClientMessage,
  parseServerMessage,
  type ServerMessage,
} from './messages';

const PNG = 'iVBORw0KGgoAAAANSUhEUg==';
const snapshot = {
  type: 'drawing.snapshot',
  turnId: 'turn-1',
  seq: 1,
  image: PNG,
};

describe('parseClientMessage', () => {
  it.each([
    { type: 'game.start' },
    snapshot,
    { type: 'turn.skip', turnId: 'turn-1' },
  ])('올바른 $type 메시지를 받아들인다', (message) => {
    expect(parseClientMessage(JSON.stringify(message))).toEqual(message);
  });

  it.each([
    ['JSON이 아닌 문자열', '{oops'],
    ['객체가 아닌 값', 'null'],
    ['모르는 type', JSON.stringify({ type: 'game.cheat' })],
    ['서버만 보낼 수 있는 type', JSON.stringify({ type: 'ai.thinking' })],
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
    { type: 'game.started', gameId: 'game-1', totalTurns: 5 },
    {
      type: 'turn.started',
      turnId: 'turn-1',
      turnNumber: 1,
      word: '자전거',
      endsAt: 1_800_000_015_000,
      serverNow: 1_800_000_000_000,
    },
    { type: 'ai.thinking', turnId: 'turn-1', seq: 1 },
    {
      type: 'ai.guess',
      turnId: 'turn-1',
      seq: 1,
      guess: '안경',
      monologue: '동그라미가 두 개네.',
      correct: false,
      containsText: false,
    },
    { type: 'turn.ended', turnId: 'turn-1', outcome: 'timeout', score: 0 },
    {
      type: 'game.ended',
      score: 0,
      turns: [{ word: '자전거', outcome: 'timeout', guesses: ['안경'] }],
    },
    { type: 'error', code: 'invalid_message', message: '잘못된 메시지예요.' },
  ];

  it.each(messages)('올바른 $type 메시지를 받아들인다', (message) => {
    expect(parseServerMessage(JSON.stringify(message))).toEqual(message);
  });

  it('5문제를 넘는 문제 번호는 거른다', () => {
    const message = { ...messages[1], turnNumber: 6 };
    expect(parseServerMessage(JSON.stringify(message))).toBeNull();
  });
});
