import { describe, expect, it } from 'vitest';
import { isCorrectGuess } from './judge';

const bicycle = { text: '자전거', synonyms: ['두발자전거'] };

const tv = { text: '텔레비전', synonyms: ['TV'] };

describe('isCorrectGuess', () => {
  it.each([
    ['제시어와 같은 말', bicycle, '자전거'],
    ['동의어', bicycle, '두발자전거'],
    ['띄어쓰기가 다른 말', bicycle, ' 두발 자전거 '],
    ['자모가 분리된 한글', bicycle, '자전거'.normalize('NFD')],
    ['대소문자가 다른 영문', tv, 'tv'],
  ])('%s은(는) 정답이다', (_, word, guess) => {
    expect(isCorrectGuess(word, guess)).toBe(true);
  });

  it.each([
    ['다른 말', '안경'],
    ['제시어를 포함한 다른 말', '자전거도로'],
    ['제시어의 일부', '자전'],
    ['빈 문자열', ''],
  ])('%s은(는) 오답이다', (_, guess) => {
    expect(isCorrectGuess(bicycle, guess)).toBe(false);
  });
});
