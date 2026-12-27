import type { Word } from './words';

/** 띄어쓰기, 영문 대소문자, 한글 조합 방식의 차이를 없앤다. */
export function normalize(text: string): string {
  return text.normalize('NFC').replace(/\s/g, '').toLowerCase();
}

export function isCorrectGuess(word: Word, guess: string): boolean {
  const answer = normalize(guess);
  return [word.text, ...word.synonyms].some(
    (accepted) => normalize(accepted) === answer,
  );
}
