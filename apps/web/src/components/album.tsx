import { RotateCcw } from 'lucide-react';
import { OUTCOME_TEXT, type AlbumItem } from '../game/game-view';
import { DrawingImage } from './drawing-image';
import { Sketchbook } from './sketchbook';

interface ResultAlbumProps {
  items: AlbumItem[];
  score: number;
  onRestart: () => void;
}

export function ResultAlbum({ items, score, onRestart }: ResultAlbumProps) {
  return (
    <main className="drawing-panel">
      <div />

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <h2>
          {items.length}문제 중 {score}개를 맞혔어요
        </h2>
      </div>

      <Sketchbook>
        <div className="album">
          <ol>
            {items.map(({ word, outcome, drawing }) => (
              <li key={word} data-outcome={outcome}>
                <span className="thumbnail">
                  <DrawingImage drawing={drawing} alt={`내가 그린 ${word}`} />
                </span>
                <div style={{ height: 10 }} />
                <span>{word}</span>
                <div style={{ height: 10 }} />
                <span className="visually-hidden">{OUTCOME_TEXT[outcome]}</span>
              </li>
            ))}
          </ol>
        </div>
      </Sketchbook>

      <div className="tools album-tools">
        <button className="restart" onClick={onRestart}>
          <RotateCcw size={24} strokeWidth={2.5} aria-hidden="true" />
          <span>한 판 더</span>
        </button>
      </div>
    </main>
  );
}
