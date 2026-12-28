import {
  DRAWING_DURATION_MS,
  TURNS_PER_GAME,
  exhaustiveCheck,
} from '@ai-catch-mind/shared';
import { GameStatus } from '../game/game-view';

interface BoardCoverProps {
  status: GameStatus;
  onStart: () => void;
}

export function BoardCover({ status, onStart }: BoardCoverProps) {
  switch (status) {
    case GameStatus.Playing:
    case GameStatus.Ended:
      return null;
    case GameStatus.Ready:
      return (
        <div className="board-cover">
          <h2>그리면 AI가 맞혀요</h2>
          <p>
            제시어를 보고 {DRAWING_DURATION_MS / 1000}초 안에 그려 주세요. 모두{' '}
            {TURNS_PER_GAME}문제예요.
          </p>
          <button className="primary" onClick={onStart}>
            게임 시작
          </button>
        </div>
      );
    case GameStatus.Connecting:
      return (
        <div className="board-cover">
          <h2>연결하는 중이에요</h2>
        </div>
      );
    case GameStatus.Disconnected:
      return (
        <div className="board-cover">
          <h2>연결이 끊겼어요</h2>
          <p>진행하던 게임은 이어서 할 수 없어요.</p>
          <button className="primary" onClick={onStart}>
            처음부터 다시 하기
          </button>
        </div>
      );
    default:
      return exhaustiveCheck(status);
  }
}
