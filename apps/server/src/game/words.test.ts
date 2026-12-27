import { describe, expect, it } from 'vitest';
import { normalize } from './judge';
import { WORDS } from './words';

describe('WORDS', () => {
  it('제시어는 100개다', () => {
    expect(WORDS).toHaveLength(100);
  });

  it('한 말이 두 제시어의 정답이 되지 않는다', () => {
    const answers = WORDS.flatMap(({ text, synonyms }) => [text, ...synonyms]);
    const normalized = answers.map(normalize);
    const duplicates = normalized.filter(
      (answer, index) => normalized.indexOf(answer) !== index,
    );
    expect(duplicates).toEqual([]);
  });
});
