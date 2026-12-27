# AI Catch Mind

그림을 그리면 AI가 실시간으로 맞히는 웹 게임입니다. 문제마다 15초, 한 판은 5문제입니다.

지금은 서버와 Claude 연결까지 만들었고, 아직 화면에서 게임을 할 수는 없습니다. 게임 규칙과 설계 이유는 [AGENTS.md](AGENTS.md)에 있습니다.

## 실행

Node 24와 pnpm이 필요합니다.

```bash
pnpm install
pnpm dev
```

- 웹: http://localhost:5173
- 서버 상태 확인: http://localhost:3000/health

### 진짜 AI로 실행하기

[Claude Console](https://platform.claude.com/settings/keys)에서 만든 API 키를 `.env`에 넣습니다. `.env`는 Git에 올라가지 않습니다. 키가 없으면 가짜 AI로 실행합니다.

```bash
cp .env.example .env
```

PNG 그림 한 장으로 AI의 답과 응답 시간을 볼 수 있습니다.

```bash
pnpm guess cat.png
```

### Docker로 실행하기

Docker로 웹과 서버를 한 이미지로 실행할 수도 있습니다. 배포할 때 쓰는 이미지와 같습니다.

```bash
docker compose up --build
```

- 게임: http://localhost:3000

`pnpm check`로 포맷, 린트, 타입, 테스트, 빌드를 한 번에 확인합니다.
