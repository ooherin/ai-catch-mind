import { describe, expect, it } from 'vitest';
import { normalize } from './judge';
import { WORDS } from './words';

describe('WORDS', () => {
  it('제시어는 100개다', () => {
    expect(WORDS).toHaveLength(100);
  });

  it('같은 제시어가 두 번 들어 있지 않다', () => {
    expect(new Set(WORDS.map(normalize)).size).toBe(WORDS.length);
  });
});
