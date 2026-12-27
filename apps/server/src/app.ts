import express from 'express';

/** 포트를 열지 않고 앱만 만들어, 테스트에서 따로 띄울 수 있게 한다. */
export function createApp({ webRoot }: { webRoot?: string } = {}) {
  const app = express();

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  if (webRoot) app.use(express.static(webRoot));

  return app;
}
