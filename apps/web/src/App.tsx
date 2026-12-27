import { DRAWING_DURATION_MS, TURNS_PER_GAME } from '@ai-catch-mind/shared';

export function App() {
  return (
    <main>
      <h1>AI Catch Mind</h1>
      <p>
        그림을 그리면 AI가 맞혀요. 문제마다 {DRAWING_DURATION_MS / 1000}초, 한
        판은 {TURNS_PER_GAME}문제예요.
      </p>
    </main>
  );
}
