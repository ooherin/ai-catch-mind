import { DRAWING_DURATION_MS, FIRST_GUESS_MS } from '@ai-catch-mind/shared';
import { expect, it } from 'vitest';
import { guessTimesFrom } from './guess-schedule';

it.each([
  ['멈추지 않으면 15초부터', FIRST_GUESS_MS, [15_000, 22_000, 30_000]],
  ['5초에 멈춰 있으면 그때부터', 5_000, [5_000, 12_000, 30_000]],
])('%s 7초 간격으로 두 번, 30초에 한 번 추측한다', (_, firstMs, expected) => {
  expect(guessTimesFrom(firstMs, DRAWING_DURATION_MS)).toEqual(expected);
});
