import { WORDS, type Word } from './words';

/** 서로 다른 제시어를 count개 고른다. random은 Math.random처럼 0 이상 1 미만이다. */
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
