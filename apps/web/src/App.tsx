import {
  ClientMessageType,
  FIRST_GUESS_DELAY_MS,
  ServerMessageType,
  TurnOutcome,
  WEB_SOCKET_PATH,
  exhaustiveCheck,
  parseServerMessage,
  type ClientMessage,
  type ServerMessage,
} from '@ai-catch-mind/shared';
import { useEffect, useRef, useState, type PointerEvent } from 'react';

const CANVAS_SIZE_PX = 512;

const OUTCOME_TEXT = {
  [TurnOutcome.Correct]: '정답!',
  [TurnOutcome.Timeout]: '시간 초과',
  [TurnOutcome.Skipped]: '건너뜀',
};

interface PlayingTurn {
  id: string;
  number: number;
  word: string;
  endsAt: number;
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const socketRef = useRef<WebSocket>(null);
  const timersRef = useRef<number[]>([]);
  const hasDrawingRef = useRef(false);
  const seqRef = useRef(0);
  const askedAtRef = useRef(0);
  const [turn, setTurn] = useState<PlayingTurn | null>(null);
  const [canDraw, setCanDraw] = useState(false);
  const [hasDrawing, setHasDrawing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [score, setScore] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    if (!turn) return;

    const timer = setInterval(
      () =>
        setSecondsLeft(
          Math.max(0, Math.ceil((turn.endsAt - Date.now()) / 1000)),
        ),
      100,
    );
    return () => clearInterval(timer);
  }, [turn]);

  const addLog = (text: string) => setLogs((previous) => [text, ...previous]);

  const send = (message: ClientMessage) =>
    socketRef.current?.send(JSON.stringify(message));

  const clearCanvas = () => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;

    context.fillStyle = 'white';
    context.fillRect(0, 0, CANVAS_SIZE_PX, CANVAS_SIZE_PX);
    hasDrawingRef.current = false;
  };

  const sendSnapshot = (turnId: string) => {
    if (!canvasRef.current || !hasDrawingRef.current) return;

    seqRef.current += 1;
    send({
      type: ClientMessageType.DrawingSnapshot,
      turnId,
      seq: seqRef.current,
      image: canvasRef.current
        .toDataURL('image/png')
        .replace('data:image/png;base64,', ''),
    });
  };

  const stopTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const receive = (message: ServerMessage) => {
    switch (message.type) {
      case ServerMessageType.GameStarted:
        setScore(0);
        setLogs([]);
        return;
      case ServerMessageType.TurnStarted: {
        const drawingMs = message.drawingEndsAt - message.serverNow;
        stopTimers();
        clearCanvas();
        setHasDrawing(false);
        setCanDraw(true);
        setTurn({
          id: message.turnId,
          number: message.turnNumber,
          word: message.word,
          endsAt: Date.now() + drawingMs,
        });
        timersRef.current = [
          window.setTimeout(
            () => sendSnapshot(message.turnId),
            FIRST_GUESS_DELAY_MS,
          ),
          window.setTimeout(() => {
            setCanDraw(false);
            sendSnapshot(message.turnId);
          }, drawingMs),
        ];
        return addLog(`── ${message.turnNumber}번 문제: ${message.word}`);
      }
      case ServerMessageType.AiThinking:
        askedAtRef.current = Date.now();
        return addLog('AI가 그림을 보는 중...');
      case ServerMessageType.AiGuess:
        return addLog(
          `AI: ${message.guess} "${message.monologue}" (${Date.now() - askedAtRef.current}ms)${message.containsText ? ' [글자가 있어 무효]' : ''}`,
        );
      case ServerMessageType.TurnEnded:
        stopTimers();
        setCanDraw(false);
        setScore(message.score);
        return addLog(OUTCOME_TEXT[message.outcome]);
      case ServerMessageType.GameEnded:
        setTurn(null);
        addLog(`게임 끝! ${message.score}점`);
        return socketRef.current?.close();
      case ServerMessageType.Error:
        return addLog(`오류: ${message.message}`);
      default:
        return exhaustiveCheck(message);
    }
  };

  const start = () => {
    const url = new URL(WEB_SOCKET_PATH, window.location.href);
    url.protocol = url.protocol.replace('http', 'ws');
    const socket = new WebSocket(url);
    socketRef.current = socket;
    socket.onopen = () => send({ type: ClientMessageType.GameStart });
    socket.onmessage = ({ data }) => {
      const message = parseServerMessage(String(data));
      if (message) receive(message);
    };
    socket.onclose = () => {
      stopTimers();
      setCanDraw(false);
      setTurn(null);
      addLog('연결이 끝났습니다.');
    };
  };

  const draw = (event: PointerEvent<HTMLCanvasElement>) => {
    const context = event.currentTarget.getContext('2d');
    if (!context || !canDraw || event.buttons !== 1) return;

    const { offsetX, offsetY } = event.nativeEvent;
    if (event.type === 'pointerdown') {
      event.currentTarget.setPointerCapture(event.pointerId);
      context.beginPath();
      context.moveTo(offsetX, offsetY);
    }
    context.lineWidth = 6;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineTo(offsetX, offsetY);
    context.stroke();
    hasDrawingRef.current = true;
    setHasDrawing(true);
  };

  return (
    <main style={{ fontFamily: 'sans-serif', padding: 16 }}>
      <h1>AI Catch Mind 시험용 화면</h1>
      {turn ? (
        <p style={{ fontSize: 20 }}>
          {turn.number}/5 <strong>{turn.word}</strong> · {secondsLeft}초 ·{' '}
          {score}점
        </p>
      ) : (
        <button onClick={start}>게임 시작</button>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE_PX}
            height={CANVAS_SIZE_PX}
            onPointerDown={draw}
            onPointerMove={draw}
            style={{
              border: '2px solid black',
              touchAction: 'none',
              opacity: canDraw ? 1 : 0.5,
            }}
          />
          <p>
            <button disabled={!canDraw} onClick={clearCanvas}>
              전체 지우기
            </button>{' '}
            <button
              disabled={!canDraw || hasDrawing}
              onClick={() =>
                turn &&
                send({ type: ClientMessageType.TurnSkip, turnId: turn.id })
              }
            >
              건너뛰기
            </button>
          </p>
        </div>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {logs.map((log, index) => (
            <li key={logs.length - index}>{log}</li>
          ))}
        </ol>
      </div>
    </main>
  );
}
