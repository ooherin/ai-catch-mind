import { createClaudeGuessRequest } from './request-claude-guess';
import { requestFakeGuess } from './request-fake-guess';
import type { RequestGuess } from './request-guess';

export function chooseGuessRequest(): RequestGuess {
  if (process.env.ANTHROPIC_API_KEY) return createClaudeGuessRequest();

  console.warn('ANTHROPIC_API_KEY가 없어 가짜 AI로 실행합니다.');
  return requestFakeGuess;
}
