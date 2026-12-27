import { WORDS, type Word } from './words';

export function pickWords(
  count: number,
  random: () => number = Math.random,
  words: readonly Word[] = WORDS,
): Word[] {
  if (count > words.length) throw new Error('제시어가 부족합니다.');
  const rest = [...words];
  return Array.from({ length: count }, () => {
    const index = Math.floor(random() * rest.length);
    return rest.splice(index, 1)[0]!;
  });
}
