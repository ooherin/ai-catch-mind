import Anthropic from '@anthropic-ai/sdk';
import { expect, it } from 'vitest';
import { createClaudeGuessRequest } from './request-claude-guess';

const answer = {
  guess: '고양이',
  monologue: '귀가 뾰족하네!',
  containsText: false,
};

function prepare(reply: { stop_reason: string; content: unknown[] }) {
  const bodies: unknown[] = [];
  const client = new Anthropic({
    apiKey: 'test',
    maxRetries: 0,
    fetch: async (_url, init) => {
      bodies.push(JSON.parse(String(init?.body)));

      return Response.json({ type: 'message', role: 'assistant', ...reply });
    },
  });

  return {
    bodies,
    requestGuess: createClaudeGuessRequest(client, 'claude-haiku-5-5'),
  };
}

const request = (guesses: string[]) => ({
  image: 'iVBORw0KGgo=',
  guesses,
  signal: new AbortController().signal,
});

it('그림과 이미 틀린 추측을 보내고 정해진 형식의 답을 받는다', async () => {
  const { bodies, requestGuess } = prepare({
    stop_reason: 'end_turn',
    content: [{ type: 'text', text: JSON.stringify(answer) }],
  });

  await expect(requestGuess(request(['안경', '모자']))).resolves.toEqual({
    text: '고양이',
    monologue: '귀가 뾰족하네!',
    containsText: false,
  });
  expect(bodies).toHaveLength(1);
  expect(JSON.stringify(bodies)).toContain('iVBORw0KGgo=');
  expect(JSON.stringify(bodies)).toContain('안경, 모자');
});

it('Claude가 답을 거절하면 실패로 처리한다', async () => {
  const { requestGuess } = prepare({ stop_reason: 'refusal', content: [] });

  await expect(requestGuess(request([]))).rejects.toThrow('refusal');
});

it('무엇인지 모르면 추측 없이 끝낸다', async () => {
  const { requestGuess } = prepare({
    stop_reason: 'end_turn',
    content: [
      { type: 'text', text: JSON.stringify({ ...answer, guess: null }) },
    ],
  });

  await expect(requestGuess(request([]))).resolves.toBeNull();
});
