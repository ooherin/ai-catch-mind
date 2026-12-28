import { ResultAlbum } from './components/album';
import { CatChatPanel } from './components/cat-panel';
import { DrawingPanel } from './components/drawing-panel';
import { ScoreBoard } from './components/score-board';
import { useDrawing } from './drawing/use-drawing';
import { GameStatus, catMoodOf } from './game/game-view';
import { useGame } from './game/use-game';

export function App() {
  const drawing = useDrawing();
  const game = useGame(drawing);
  const { view } = game;

  return (
    <div className="game">
      <header>
        <h1>루루의 캐치마인드</h1>
        {view.status === GameStatus.Playing && (
          <ScoreBoard totalTurns={view.totalTurns} results={view.results} />
        )}
      </header>

      {view.status === GameStatus.Ended ? (
        <ResultAlbum
          items={view.album}
          score={view.score}
          onRestart={game.start}
        />
      ) : (
        <DrawingPanel
          drawing={drawing}
          game={game}
          isToolsShow={view.status === 'playing'}
        />
      )}

      <CatChatPanel
        mood={catMoodOf(view)}
        speech={view.speech}
        isThinking={view.thinkingSeq !== null}
      />
    </div>
  );
}
