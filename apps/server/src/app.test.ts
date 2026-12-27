import type { AddressInfo } from 'node:net';
import { afterEach, expect, it } from 'vitest';
import { createApp } from './app';

let close: (() => void) | undefined;
afterEach(() => close?.());

it('GET /health는 서버가 살아 있음을 알린다', async () => {
  const server = createApp().listen(0);
  close = () => server.close();
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;

  const response = await fetch(`http://localhost:${port}/health`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: 'ok' });
});
