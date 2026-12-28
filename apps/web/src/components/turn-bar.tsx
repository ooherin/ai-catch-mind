import type { TurnView } from '../game/game-view';
import { Countdown } from './countdown';

export function TurnBar({ turn }: { turn: TurnView | null }) {
  if (!turn) return <div className="turn-bar" />;

  return (
    <div className="turn-bar">
      <p className="word">
        <span>제시어</span> <strong>{turn.word}</strong>
      </p>
      {turn.canDraw ? (
        <Countdown key={turn.id} durationMs={turn.drawingMs} />
      ) : (
        <p className="drawing-ended">그리기 끝!</p>
      )}
    </div>
  );
}
