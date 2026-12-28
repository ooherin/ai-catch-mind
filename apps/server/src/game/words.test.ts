import { TURNS_PER_GAME } from '@ai-catch-mind/shared';
import { describe, expect, it } from 'vitest';
import { normalizeAnswer } from './answer';
import { WORDS } from './words';

describe('WORDS', () => {
  it('한 판에 낼 문제보다 제시어가 많다', () => {
    expect(WORDS.length).toBeGreaterThan(TURNS_PER_GAME);
  });

  it('같은 제시어가 두 번 들어 있지 않다', () => {
    expect(new Set(WORDS.map(normalizeAnswer)).size).toBe(WORDS.length);
  });
});
