import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createClaudeGuessRequest } from './ai/request-claude-guess';

const [imagePath] = process.argv.slice(2);

if (!imagePath || !process.env.ANTHROPIC_API_KEY) {
  console.error(
    '사용법: .env에 ANTHROPIC_API_KEY를 넣고 pnpm guess <그림.png>',
  );
  process.exit(1);
}

const image = await readFile(
  resolve(process.env.INIT_CWD ?? '.', imagePath),
  'base64',
);
const startedAt = performance.now();
const guess = await createClaudeGuessRequest()({
  image,
  guesses: [],
  signal: AbortSignal.timeout(30_000),
});

console.log(guess ?? 'AI가 무엇인지 몰라 말하지 않았습니다.');
console.log(`응답 시간: ${Math.round(performance.now() - startedAt)}ms`);
