import type { PointerEvent, RefObject } from 'react';
import { BOARD_SIZE_PX } from '../drawing/constants';

const MAIN_BUTTON = 0;

type StrokeEvent = PointerEvent<HTMLCanvasElement>;

interface DrawingCanvasProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  canDraw: boolean;
  onStrokeBegin: (event: StrokeEvent) => void;
  onStrokeContinue: (event: StrokeEvent) => void;
  onStrokeEnd: () => void;
}

export function DrawingCanvas({
  canvasRef,
  canDraw,
  onStrokeBegin,
  onStrokeContinue,
  onStrokeEnd,
}: DrawingCanvasProps) {
  return (
    <canvas
      ref={canvasRef}
      width={BOARD_SIZE_PX}
      height={BOARD_SIZE_PX}
      aria-label="그림판"
      data-can-draw={canDraw}
      onPointerDown={(event) => {
        if (canDraw && event.button === MAIN_BUTTON) onStrokeBegin(event);
      }}
      onPointerMove={(event) => {
        if (canDraw) onStrokeContinue(event);
      }}
      onPointerUp={onStrokeEnd}
      onPointerCancel={onStrokeEnd}
    />
  );
}
