import type { PointerEvent } from 'react';
import { DrawingTool } from '../drawing/constants';
import type { useDrawing } from '../drawing/use-drawing';
import type { GameView } from '../game/game-view';
import type { useGame } from '../game/use-game';
import { BoardCover } from './board-cover';
import { DrawingCanvas } from './drawing-canvas';
import { DrawingImage } from './drawing-image';
import { DrawingTools } from './drawing-tools';
import { Palette } from './palette';
import { Sketchbook, type FlippingPage } from './sketchbook';
import { TurnBar } from './turn-bar';

interface DrawingPanelProps {
  drawing: ReturnType<typeof useDrawing>;
  game: ReturnType<typeof useGame>;
  isToolsShow: boolean;
}

export function DrawingPanel({
  drawing,
  game,
  isToolsShow,
}: DrawingPanelProps) {
  const { canvasRef, tool, penColor } = drawing;
  const { view, guessAfterPause } = game;
  const canDraw = view.turn?.canDraw ?? false;

  const beginStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    drawing.beginStroke(event);
    game.markStrokeStarted();
    guessAfterPause();
  };

  const continueStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    if (drawing.continueStroke(event)) guessAfterPause();
  };

  const undoStroke = () => {
    drawing.undo();
    guessAfterPause();
  };

  return (
    <main className="drawing-panel">
      <TurnBar turn={view.turn} />

      {isToolsShow === true && (
        <Palette
          selectedColor={tool === DrawingTool.Pen ? penColor : null}
          disabled={!canDraw}
          onPick={drawing.pickPenColor}
        />
      )}

      <Sketchbook flippingPage={flippingPageOf(view)}>
        <DrawingCanvas
          canvasRef={canvasRef}
          canDraw={canDraw}
          onStrokeBegin={beginStroke}
          onStrokeContinue={continueStroke}
          onStrokeEnd={drawing.endStroke}
        />
        <BoardCover status={view.status} onStart={game.start} />
      </Sketchbook>

      {isToolsShow === true && (
        <DrawingTools
          tool={tool}
          canDraw={canDraw}
          hasDrawing={view.turn?.hasDrawing ?? false}
          onToolChange={drawing.setTool}
          onUndo={undoStroke}
          onClear={drawing.clear}
          onSkip={game.skip}
        />
      )}
    </main>
  );
}

function flippingPageOf({ turn, drawings }: GameView): FlippingPage | null {
  if (!turn || turn.number === 1) return null;

  return {
    id: turn.id,
    content: <DrawingImage drawing={drawings.at(-1) ?? null} alt="" />,
  };
}
