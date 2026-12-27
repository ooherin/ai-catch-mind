import { describe, expect, it } from 'vitest';
import { pickWords } from './pick-words';
import { WORDS } from './words';

describe('pickWords', () => {
  it('같은 제시어를 두 번 고르지 않는다', () => {
    const picked = pickWords(WORDS.length);
    expect(new Set(picked).size).toBe(WORDS.length);
  });

  it('요청한 개수만큼 제시어에서 고른다', () => {
    const picked = pickWords(5);
    expect(picked).toHaveLength(5);
    expect(WORDS).toEqual(expect.arrayContaining(picked));
  });

  it('제시어보다 많이 요청하면 오류를 낸다', () => {
    expect(() => pickWords(WORDS.length + 1)).toThrow();
  });
});
