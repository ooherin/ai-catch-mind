import { describe, expect, it } from 'vitest';
import { normalizeAnswer } from './answer';
import { WORDS } from './words';

describe('WORDS', () => {
  it('제시어는 30개다', () => {
    expect(WORDS).toHaveLength(30);
  });

  it('같은 제시어가 두 번 들어 있지 않다', () => {
    expect(new Set(WORDS.map(normalizeAnswer)).size).toBe(WORDS.length);
  });
});
