import { exhaustiveCheck } from '@ai-catch-mind/shared';
import answerCat from '../assets/answer-cat.webp';
import happyCat from '../assets/happy-cat.webp';
import hiCat from '../assets/hi-cat.webp';
import sadCat from '../assets/sad-cat.webp';
import thinkingCat from '../assets/thinking-cat.webp';
import { CatMood, SpeechType, type Speech } from '../game/game-view';

const CAT_IMAGES = [
  { mood: CatMood.Hi, src: hiCat, alt: '손을 흔드는 고양이' },
  { mood: CatMood.Thinking, src: thinkingCat, alt: '생각하는 고양이' },
  { mood: CatMood.Answer, src: answerCat, alt: '정답을 외치는 고양이' },
  { mood: CatMood.Happy, src: happyCat, alt: '기뻐하는 고양이' },
  { mood: CatMood.Sad, src: sadCat, alt: '시무룩한 고양이' },
];

interface CatPanelProps {
  speech: Speech;
  mood: CatMood;
  isThinking: boolean;
}

export function CatChatPanel({ speech, mood, isThinking }: CatPanelProps) {
  const isCorrect =
    !isThinking &&
    speech.type === SpeechType.Guess &&
    speech.isResultShown &&
    speech.correct;

  return (
    <section className="cat-panel" aria-label="AI 고양이">
      <div className="speech-bubble" data-correct={isCorrect} role="status">
        {isThinking ? <ThinkingDots /> : <SpeechText speech={speech} />}
        <BubbleTail />
      </div>
      <div className="cat">
        {CAT_IMAGES.map((image) => (
          <img
            key={image.mood}
            src={image.src}
            alt={image.alt}
            hidden={image.mood !== mood}
          />
        ))}
      </div>
    </section>
  );
}

function BubbleTail() {
  return (
    <svg className="bubble-tail" viewBox="0 0 28 18" aria-hidden="true">
      <path
        className="bubble-tail-fill"
        d="M3 0V1.5C4.5 8.5 10 14 18 15C21.5 15.4 22.6 12.8 21 10.8C19.4 8.6 19 5 19 1.5V0Z"
      />
      <path
        className="bubble-tail-line"
        d="M3 1.5C4.5 8.5 10 14 18 15C21.5 15.4 22.6 12.8 21 10.8C19.4 8.6 19 5 19 1.5"
      />
    </svg>
  );
}

function ThinkingDots() {
  return (
    <div className="thinking" aria-label="그림을 보는 중">
      <span />
      <span />
      <span />
    </div>
  );
}

function describeResult({
  correct,
  isResultShown,
}: {
  correct: boolean;
  isResultShown: boolean;
}): string {
  if (!isResultShown) return '두구두구...';

  return correct ? '정답이다냥!' : '아니었냥? 괜찮다냥!';
}

function SpeechText({ speech }: { speech: Speech }) {
  switch (speech.type) {
    case SpeechType.Line:
      return <p>{speech.text}</p>;
    case SpeechType.Guess:
      return (
        <>
          <p>{speech.monologue}</p>
          <strong>{speech.guess}!</strong>
          <small>{describeResult(speech)}</small>
        </>
      );
    default:
      return exhaustiveCheck(speech);
  }
}
