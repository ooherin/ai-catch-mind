import {
  ClientMessageType,
  ServerMessageType,
  WEB_SOCKET_PATH,
  exhaustiveCheck,
  parseServerMessage,
  type ClientMessage,
  type ServerMessage,
} from '@ai-catch-mind/shared';
import { useEffect, useReducer, useRef } from 'react';
import {
  BrowserEventType,
  INITIAL_GAME_VIEW,
  updateGameView,
} from './game-view';
import { useSpeechTimers } from './use-speech-timers';
import { useTurnTimers } from './use-turn-timers';

interface GameBoard {
  clear: () => void;
  takeSnapshot: () => string | null;
}

export function useGame(board: GameBoard) {
  const [view, dispatch] = useReducer(updateGameView, INITIAL_GAME_VIEW);
  const socketRef = useRef<WebSocket>(null);
  const seqRef = useRef(0);
  const turnTimers = useTurnTimers();
  useSpeechTimers(view, dispatch);

  useEffect(() => {
    return () => {
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, []);

  const send = (message: ClientMessage) =>
    socketRef.current?.send(JSON.stringify(message));

  const sendSnapshot = (turnId: string) => {
    const image = board.takeSnapshot();
    if (!image) return;

    seqRef.current += 1;
    send({
      type: ClientMessageType.DrawingSnapshot,
      turnId,
      seq: seqRef.current,
      image,
    });
  };

  const beginDrawing = (turnId: string, drawingMs: number) => {
    board.clear();
    turnTimers.start(drawingMs, {
      hasDrawing: () => board.takeSnapshot() !== null,
      onGuess: () => sendSnapshot(turnId),
      onDrawingEnd: () =>
        dispatch({ type: BrowserEventType.DrawingEnded, turnId }),
    });
  };

  const receive = (message: ServerMessage) => {
    dispatch(message);

    switch (message.type) {
      case ServerMessageType.TurnStarted:
        beginDrawing(message.turnId, message.drawingEndsAt - message.serverNow);
        break;

      case ServerMessageType.TurnEnded:
        turnTimers.stop();
        dispatch({
          type: BrowserEventType.DrawingKept,
          drawing: board.takeSnapshot(),
        });
        break;

      case ServerMessageType.GameEnded:
        socketRef.current?.close();
        break;

      case ServerMessageType.GameStarted:
      case ServerMessageType.AiThinking:
      case ServerMessageType.AiGuess:
      case ServerMessageType.Error:
        break;

      default:
        exhaustiveCheck(message);
    }
  };

  const start = () => {
    const url = new URL(WEB_SOCKET_PATH, window.location.href);
    url.protocol = url.protocol.replace('http', 'ws');

    const socket = new WebSocket(url);
    socketRef.current = socket;
    dispatch({ type: BrowserEventType.ConnectStarted });

    socket.onopen = () => send({ type: ClientMessageType.GameStart });

    socket.onmessage = ({ data }) => {
      const message = parseServerMessage(String(data));
      if (message && socketRef.current === socket) receive(message);
    };

    socket.onclose = () => {
      if (socketRef.current !== socket) return;

      turnTimers.stop();
      dispatch({ type: BrowserEventType.Disconnected });
    };
  };

  const skip = () => {
    if (view.turn)
      send({ type: ClientMessageType.TurnSkip, turnId: view.turn.id });
  };

  const markStrokeStarted = () =>
    dispatch({ type: BrowserEventType.StrokeStarted });

  return {
    view,
    start,
    skip,
    markStrokeStarted,
    guessAfterPause: turnTimers.restartPause,
  };
}
