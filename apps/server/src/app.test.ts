import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { createApp } from './app';

const cleanups: (() => unknown)[] = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup();
});

async function startApp(options?: Parameters<typeof createApp>[0]) {
  const server = createApp(options).listen(0);
  cleanups.push(() => server.close());
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;

  return `http://localhost:${port}`;
}

it('GET /health는 서버가 살아 있음을 알린다', async () => {
  const url = await startApp();

  const response = await fetch(`${url}/health`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: 'ok' });
});

it('빌드된 웹 화면을 같은 주소에서 내보낸다', async () => {
  const webRoot = await mkdtemp(join(tmpdir(), 'web-'));
  cleanups.push(() => rm(webRoot, { recursive: true }));
  await writeFile(join(webRoot, 'index.html'), '<h1>게임</h1>');
  const url = await startApp({ webRoot });

  const response = await fetch(url);

  expect(response.status).toBe(200);
  expect(await response.text()).toBe('<h1>게임</h1>');
});
