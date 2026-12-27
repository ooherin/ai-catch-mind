import { describe, expect, it } from 'vitest';
import { isCorrectGuess } from './answer';

describe('isCorrectGuess', () => {
  it.each([
    ['제시어와 같은 말', '자전거'],
    ['띄어쓰기가 다른 말', ' 자 전거 '],
    ['자모가 분리된 한글', '자전거'.normalize('NFD')],
  ])('%s은(는) 정답이다', (_, guess) => {
    expect(isCorrectGuess('자전거', guess)).toBe(true);
  });

  it.each([
    ['비슷한 말', '두발자전거'],
    ['다른 말', '안경'],
    ['제시어의 일부', '자전'],
    ['빈 문자열', ''],
  ])('%s은(는) 오답이다', (_, guess) => {
    expect(isCorrectGuess('자전거', guess)).toBe(false);
  });
});
