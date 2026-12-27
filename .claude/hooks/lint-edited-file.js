import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { text } from 'node:stream/consumers';

const { tool_input: input } = JSON.parse(await text(process.stdin));
const file = input?.file_path;

if (!file || !/\.(ts|tsx|js|jsx|mjs)$/.test(file) || !existsSync(file)) {
  process.exit(0);
}

const result = spawnSync(
  'node_modules/.bin/eslint',
  ['--no-warn-ignored', '--pass-on-unpruned-suppressions', file],
  { encoding: 'utf8' },
);

if (result.status !== 0) {
  console.error(result.error?.message ?? result.stdout + result.stderr);
  process.exit(2);
}
