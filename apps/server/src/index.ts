import { fileURLToPath } from 'node:url';
import { createApp } from './app';

const port = Number(process.env.PORT ?? 3000);
const webRoot = fileURLToPath(new URL('../../web/dist', import.meta.url));

const server = createApp({ webRoot }).listen(port, (error) => {
  if (error) throw error;

  console.log(`서버 실행 중: http://localhost:${port}`);
});

process.once('SIGTERM', () => server.close());
