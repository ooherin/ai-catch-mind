import { sampleSize, shuffle } from 'es-toolkit';
import { WORDS } from './words';

export function pickWords(count: number): string[] {
  return shuffle(sampleSize(WORDS, count));
}
