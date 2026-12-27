# AI Catch Mind

사용자가 그림을 그리면 AI가 맞히는 1인용 웹 게임이다. 기획과 선택 이유는 `docs/plan.md`에 있다.

## 구조

- `apps/web`: React 화면과 Canvas
- `apps/server`: Express 서버, 게임 진행, Claude 호출
- `packages/shared`: 게임 상수와 WebSocket 메시지의 Zod 스키마

## 명령

- `pnpm install`: 의존성 설치 (Node 24)
- `pnpm dev`: 웹과 서버를 함께 실행
- `pnpm check`: 포맷, 린트, 타입, 테스트, 빌드를 모두 확인

## 규칙

- `main`에 직접 푸시하지 않는다. 모든 변경은 풀 리퀘스트로 리뷰와 승인을 받은 뒤 합친다.
- 시간, 정답, 점수는 서버가 정한다. 브라우저의 값을 믿지 않는다.
- WebSocket 메시지는 `packages/shared`의 스키마로만 정의하고, 받는 쪽에서 검사한다.
- 자동 테스트에서 실제 Claude API를 호출하지 않는다.
- API 키는 서버 환경 변수로만 읽는다. 저장소와 브라우저 코드에 넣지 않는다.
- 동작이 기획과 달라지면 `docs/plan.md`도 함께 고친다.
