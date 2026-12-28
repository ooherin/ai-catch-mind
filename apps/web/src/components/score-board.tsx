import { OUTCOME_TEXT, type TurnResult } from '../game/game-view';

interface ScoreBoardProps {
  totalTurns: number;
  results: TurnResult[];
}

export function ScoreBoard({ totalTurns, results }: ScoreBoardProps) {
  return (
    <ol className="score-board" aria-label="문제별 결과">
      {Array.from({ length: totalTurns }, (_, index) => {
        const outcome = results[index]?.outcome;

        return (
          <li
            key={index}
            data-outcome={outcome}
            aria-label={`${index + 1}번 ${outcome ? OUTCOME_TEXT[outcome] : '남음'}`}
          />
        );
      })}
    </ol>
  );
}
