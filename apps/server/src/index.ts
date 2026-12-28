import { fileURLToPath } from 'node:url';
import { chooseGuessRequest } from './ai/choose-guess-request';
import { createApp } from './app';
import { attachGameServer } from './game-server';

const port = Number(process.env.PORT ?? 3000);
const webRoot = fileURLToPath(new URL('../../web/dist', import.meta.url));

const server = createApp({ webRoot }).listen(port, (error) => {
  if (error) throw error;

  console.log(`서버 실행 중: http://localhost:${port}`);
});

const gameServer = attachGameServer(server, chooseGuessRequest());

process.once('SIGTERM', () => {
  server.close();
  for (const socket of gameServer.clients) socket.terminate();
});
