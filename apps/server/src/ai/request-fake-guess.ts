import { setTimeout as sleep } from 'node:timers/promises';
import { sample } from 'es-toolkit';
import type { AiGuess } from '../game/game-type';
import { WORDS } from '../game/words';
import type { GuessRequest } from './request-guess';

const FAKE_ANSWER_MS = 1_000;

const UNKNOWN_CHANCE = 0.25;

const MONOLOGUES = [
  '이 선은 뭔가 익숙한데...',
  '조금만 더 그려 주면 알 것 같아!',
  '이번에는 진짜 알겠다!',
  '음, 이 모양은 혹시?',
];

export async function requestFakeGuess({
  guesses,
  signal,
}: GuessRequest): Promise<AiGuess | null> {
  await sleep(FAKE_ANSWER_MS, undefined, { signal });
  if (Math.random() < UNKNOWN_CHANCE) return null;

  return {
    text: sample(WORDS.filter((word) => !guesses.includes(word))),
    monologue: sample(MONOLOGUES),
    containsText: false,
  };
}
