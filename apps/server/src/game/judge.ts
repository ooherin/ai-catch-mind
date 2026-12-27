import type { Word } from './words';

export function normalize(text: string): string {
  return text.normalize('NFC').replace(/\s/g, '').toLowerCase();
}

export function isCorrectGuess(word: Word, guess: string): boolean {
  const answer = normalize(guess);
  return [word.text, ...word.synonyms].some(
    (accepted) => normalize(accepted) === answer,
  );
}
