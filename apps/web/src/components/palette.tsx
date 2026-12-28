import { PenColor } from '../drawing/constants';

const PALETTE = [
  { color: PenColor.Black, label: '검정' },
  { color: PenColor.Red, label: '빨강' },
  { color: PenColor.Orange, label: '주황' },
  { color: PenColor.Yellow, label: '노랑' },
  { color: PenColor.Green, label: '초록' },
  { color: PenColor.Blue, label: '파랑' },
  { color: PenColor.Pink, label: '분홍' },
  { color: PenColor.Brown, label: '갈색' },
];

interface PaletteProps {
  selectedColor: PenColor | null;
  disabled: boolean;
  onPick: (color: PenColor) => void;
}

export function Palette({ selectedColor, disabled, onPick }: PaletteProps) {
  return (
    <div className="palette" role="group" aria-label="펜 색깔">
      {PALETTE.map(({ color, label }) => (
        <button
          key={color}
          aria-label={label}
          aria-pressed={color === selectedColor}
          disabled={disabled}
          onClick={() => onPick(color)}
        >
          <span style={{ background: color }} />
        </button>
      ))}
    </div>
  );
}
