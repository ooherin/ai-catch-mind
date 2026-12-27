import { describe, expect, it } from 'vitest';
import { pickWords } from './pick-words';
import { WORDS } from './words';

describe('pickWords', () => {
  it('같은 제시어를 두 번 고르지 않는다', () => {
    const picked = pickWords(WORDS.length);
    expect(new Set(picked).size).toBe(WORDS.length);
  });

  it.each([
    ['가장 작은', 0],
    ['가장 큰', 1 - Number.EPSILON],
  ])('random이 %s 값이어도 요청한 개수를 고른다', (_, value) => {
    const picked = pickWords(5, () => value);
    expect(picked).toHaveLength(5);
    expect(picked).not.toContain(undefined);
  });

  it('제시어보다 많이 요청하면 오류를 낸다', () => {
    expect(() => pickWords(WORDS.length + 1)).toThrow();
  });
});
