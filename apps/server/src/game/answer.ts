export function normalizeAnswer(text: string): string {
  return text.normalize('NFC').replace(/\s/g, '');
}

export function isCorrectGuess(word: string, guess: string): boolean {
  return normalizeAnswer(guess) === normalizeAnswer(word);
}
