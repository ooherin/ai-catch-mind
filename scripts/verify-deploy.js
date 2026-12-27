import { setTimeout as sleep } from 'node:timers/promises';

const RETRY_INTERVAL_MS = 5_000;
const TIMEOUT_MS = 5 * 60_000;

const [baseUrl, expectedVersion] = process.argv.slice(2);

if (!baseUrl || !expectedVersion) {
  console.error('사용법: node scripts/verify-deploy.js <주소> <버전>');
  process.exit(1);
}

const request = async (path) => {
  const response = await fetch(new URL(path, baseUrl), {
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`${path} 응답 코드 ${response.status}`);

  return response;
};

const verify = async () => {
  const version = (await (await request('/version.txt')).text()).trim();
  if (version !== expectedVersion) {
    throw new Error(`아직 다른 버전이 실행 중: ${version}`);
  }

  const { status } = await (await request('/health')).json();
  if (status !== 'ok') throw new Error(`서버 상태 이상: ${status}`);

  const html = await (await request('/')).text();
  if (!html.includes('id="root"')) throw new Error('게임 화면이 없음');
};

const deadline = Date.now() + TIMEOUT_MS;

while (true) {
  try {
    await verify();
    console.log(`배포 확인 완료: ${expectedVersion}`);
    break;
  } catch (error) {
    if (Date.now() + RETRY_INTERVAL_MS > deadline) {
      console.error(`배포 확인 실패: ${error.message}`);
      process.exit(1);
    }
    console.log(`다시 확인: ${error.message}`);
    await sleep(RETRY_INTERVAL_MS);
  }
}
