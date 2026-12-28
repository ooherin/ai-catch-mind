import { Eraser, Pencil, Trash2, Undo2, type LucideIcon } from 'lucide-react';
import { DrawingTool } from '../drawing/constants';

interface DrawingToolsProps {
  tool: DrawingTool;
  canDraw: boolean;
  hasDrawing: boolean;
  onToolChange: (tool: DrawingTool) => void;
  onUndo: () => void;
  onClear: () => void;
  onSkip: () => void;
}

export function DrawingTools({
  tool,
  canDraw,
  hasDrawing,
  onToolChange,
  onUndo,
  onClear,
  onSkip,
}: DrawingToolsProps) {
  const canEdit = canDraw && hasDrawing;

  return (
    <div className="tools">
      <ToolButton
        icon={Pencil}
        label="펜"
        isSelected={tool === DrawingTool.Pen}
        disabled={!canDraw}
        onClick={() => onToolChange(DrawingTool.Pen)}
      />
      <ToolButton
        icon={Eraser}
        label="지우개"
        isSelected={tool === DrawingTool.Eraser}
        disabled={!canDraw}
        onClick={() => onToolChange(DrawingTool.Eraser)}
      />
      <ToolButton
        icon={Undo2}
        label="되돌리기"
        disabled={!canEdit}
        onClick={onUndo}
      />
      <ToolButton
        icon={Trash2}
        label="비우기"
        disabled={!canEdit}
        onClick={onClear}
      />
      <button
        className="skip"
        disabled={!canDraw || hasDrawing}
        onClick={onSkip}
      >
        SKIP
      </button>
    </div>
  );
}

interface ToolButtonProps {
  icon: LucideIcon;
  label: string;
  isSelected?: boolean;
  disabled: boolean;
  onClick: () => void;
}

function ToolButton({
  icon: Icon,
  label,
  isSelected,
  disabled,
  onClick,
}: ToolButtonProps) {
  return (
    <button
      aria-label={label}
      aria-pressed={isSelected}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={28} strokeWidth={2.5} aria-hidden="true" />
    </button>
  );
}
