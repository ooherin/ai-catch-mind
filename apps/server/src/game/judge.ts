export function normalize(text: string): string {
  return text.normalize('NFC').replace(/\s/g, '');
}

export function isCorrectGuess(word: string, guess: string): boolean {
  return normalize(guess) === normalize(word);
}
