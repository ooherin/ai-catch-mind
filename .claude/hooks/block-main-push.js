import { spawnSync } from 'node:child_process';
import { text } from 'node:stream/consumers';

const { tool_input: input, cwd } = JSON.parse(await text(process.stdin));
const pushes = [
  ...(input?.command ?? '').matchAll(
    /\bgit\s+(?:-\S+\s+(?:\S+\s+)?)*push\b([^;&|\n]*)/g,
  ),
];

const currentBranch = () =>
  spawnSync('git', ['branch', '--show-current'], {
    cwd,
    encoding: 'utf8',
  }).stdout?.trim();

const targetsMain = ([, rawArgs]) => {
  const args = rawArgs.replace(/["']/g, '').trim().split(/\s+/);
  if (args.some((arg) => arg === '--all' || arg === '--mirror')) return true;

  const refspecs = args.filter((arg) => arg && !arg.startsWith('-')).slice(1);
  if (refspecs.length === 0) return currentBranch() === 'main';

  return refspecs.some((refspec) => {
    const target = refspec.replace(/^\+/, '').split(':').at(-1);
    return (
      target === 'main' ||
      target === 'refs/heads/main' ||
      (target === 'HEAD' && currentBranch() === 'main')
    );
  });
};

if (pushes.some(targetsMain)) {
  console.error('main에 직접 푸시할 수 없다. 브랜치를 올리고 PR을 만든다.');
  process.exit(2);
}
