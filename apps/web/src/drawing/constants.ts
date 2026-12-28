export const BOARD_SIZE_PX = 1024;

export const PNG_DATA_URL_PREFIX = 'data:image/png;base64,';

export const DrawingTool = {
  Pen: 'pen',
  Eraser: 'eraser',
} as const;

export type DrawingTool = (typeof DrawingTool)[keyof typeof DrawingTool];

export const PenColor = {
  Black: '#000000',
  Red: '#e53935',
  Orange: '#fb8c00',
  Yellow: '#fdd835',
  Green: '#43a047',
  Blue: '#1e88e5',
  Pink: '#f48fb1',
  Brown: '#795548',
} as const;

export type PenColor = (typeof PenColor)[keyof typeof PenColor];

export const ERASER_COLOR = 'white';

export const LINE_WIDTH: Record<DrawingTool, number> = {
  [DrawingTool.Pen]: 12,
  [DrawingTool.Eraser]: 64,
};

export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  tool: DrawingTool;
  color: string;
  points: Point[];
}
