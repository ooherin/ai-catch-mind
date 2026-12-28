import { SNAPSHOT_SIZE_PX } from '@ai-catch-mind/shared';
import { useRef, useState, type PointerEvent } from 'react';
import {
  BOARD_SIZE_PX,
  DrawingTool,
  ERASER_COLOR,
  LINE_WIDTH,
  PNG_DATA_URL_PREFIX,
  PenColor,
  type Point,
  type Stroke,
} from './constants';

export function useDrawing() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke>(null);
  const [tool, setTool] = useState<DrawingTool>(DrawingTool.Pen);
  const [penColor, setPenColor] = useState<PenColor>(PenColor.Black);

  const pickPenColor = (color: PenColor) => {
    setTool(DrawingTool.Pen);
    setPenColor(color);
  };

  const repaint = () => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;

    context.fillStyle = 'white';
    context.fillRect(0, 0, BOARD_SIZE_PX, BOARD_SIZE_PX);
    strokesRef.current.forEach((stroke) =>
      paintLine(context, stroke, stroke.points),
    );
  };

  const clear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setTool(DrawingTool.Pen);
    repaint();
  };

  const undo = () => {
    strokesRef.current = strokesRef.current.slice(0, -1);
    activeStrokeRef.current = null;
    repaint();
  };

  const takeSnapshot = () => {
    const hasPenStroke = strokesRef.current.some(
      (stroke) => stroke.tool === DrawingTool.Pen,
    );
    if (!canvasRef.current || !hasPenStroke) return null;

    const snapshot = document.createElement('canvas');
    snapshot.width = SNAPSHOT_SIZE_PX;
    snapshot.height = SNAPSHOT_SIZE_PX;

    snapshot
      .getContext('2d')
      ?.drawImage(canvasRef.current, 0, 0, SNAPSHOT_SIZE_PX, SNAPSHOT_SIZE_PX);

    return snapshot.toDataURL('image/png').replace(PNG_DATA_URL_PREFIX, '');
  };

  const beginStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    const context = event.currentTarget.getContext('2d');
    if (!context) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const point = toBoardPoint(event);
    const stroke = {
      tool,
      color: tool === DrawingTool.Pen ? penColor : ERASER_COLOR,
      points: [point],
    };
    activeStrokeRef.current = stroke;
    strokesRef.current = [...strokesRef.current, stroke];
    paintLine(context, stroke, stroke.points);
  };

  const continueStroke = (event: PointerEvent<HTMLCanvasElement>): boolean => {
    const context = event.currentTarget.getContext('2d');
    const stroke = activeStrokeRef.current;
    const previous = stroke?.points.at(-1);
    if (!context || !stroke || !previous) return false;

    const point = toBoardPoint(event);
    stroke.points.push(point);
    paintLine(context, stroke, [previous, point]);

    return true;
  };

  const endStroke = () => {
    activeStrokeRef.current = null;
  };

  return {
    canvasRef,
    tool,
    setTool,
    penColor,
    pickPenColor,
    clear,
    undo,
    takeSnapshot,
    beginStroke,
    continueStroke,
    endStroke,
  };
}

function toBoardPoint(event: PointerEvent<HTMLCanvasElement>): Point {
  const { clientWidth, clientHeight } = event.currentTarget;
  const { offsetX, offsetY } = event.nativeEvent;

  return {
    x: (offsetX / clientWidth) * BOARD_SIZE_PX,
    y: (offsetY / clientHeight) * BOARD_SIZE_PX,
  };
}

function paintLine(
  context: CanvasRenderingContext2D,
  { tool, color }: Stroke,
  points: Point[],
): void {
  const [first] = points;
  if (!first) return;

  context.strokeStyle = color;
  context.lineWidth = LINE_WIDTH[tool];
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(first.x, first.y);
  points.forEach(({ x, y }) => context.lineTo(x, y));
  context.stroke();
}
