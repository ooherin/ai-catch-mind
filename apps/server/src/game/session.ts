import { randomUUID } from 'node:crypto';
import {
  ServerMessageType,
  TURNS_PER_GAME,
  type ServerMessage,
} from '@ai-catch-mind/shared';
import {
  advance,
  applyGuess,
  canDraw,
  createGame,
  currentTurn,
  nextDeadline,
  scoreOf,
  skipTurn,
  GuessVerdict,
  PhaseName,
  type Game,
  type Guess,
} from './game';
import { pickWords } from './pick-words';
import type { Word } from './words';

/**
 * 한 판의 진행을 맡는다. 게임 규칙(game.ts)에 현재 시각과 타이머를 연결하고,
 * 상태가 바뀔 때마다 브라우저에 보낼 메시지를 만든다.
 */
export class GameSession {
  private game: Game;
  private timer: NodeJS.Timeout | undefined;
  /** 응답을 기다리는 AI 호출. 한 판에 동시에 하나만 있다. */
  private pending: { turnId: string; seq: number } | null = null;

  constructor(
    private readonly send: (message: ServerMessage) => void,
    words: readonly Word[] = pickWords(TURNS_PER_GAME),
  ) {
    const now = Date.now();
    this.game = createGame(
      words.map((word) => ({ id: randomUUID(), word })),
      now,
    );
    this.send({
      type: ServerMessageType.GameStarted,
      gameId: randomUUID(),
      totalTurns: words.length,
    });
    this.announcePhase(now);
    this.schedule(now);
  }

  skip(turnId: string): void {
    const now = Date.now();
    this.update(skipTurn(this.game, turnId, now), now);
  }

  /** AI 호출을 시작해도 되면 true. 시간이 끝났거나 다른 호출이 진행 중이면 false. */
  beginGuess(turnId: string, seq: number): boolean {
    if (this.pending || !canDraw(this.game, turnId, Date.now())) return false;
    this.pending = { turnId, seq };
    this.send({ type: ServerMessageType.AiThinking, turnId, seq });
    return true;
  }

  /** AI 호출이 끝났음을 알린다. 실패했으면 result는 null이다. */
  finishGuess(
    turnId: string,
    seq: number,
    result: (Guess & { monologue: string }) | null,
  ): void {
    // 문제가 바뀐 뒤 도착한 응답이 새 문제의 호출을 끝낸 것으로 처리하지 않게 한다.
    if (this.pending?.turnId !== turnId || this.pending.seq !== seq) return;
    this.pending = null;

    const now = Date.now();
    if (!result) return this.update(this.game, now);

    const { game, verdict } = applyGuess(this.game, turnId, result, now);
    if (verdict) {
      this.send({
        type: ServerMessageType.AiGuess,
        turnId,
        seq,
        guess: result.text,
        monologue: result.monologue,
        correct: verdict === GuessVerdict.Correct,
        containsText: result.containsText,
      });
    }
    this.update(game, now);
  }

  /** 연결이 끊겼을 때 타이머를 정리한다. */
  stop(): void {
    clearTimeout(this.timer);
    this.pending = null;
  }

  /** 새 상태를 적용하고, 이미 지난 시각이 있으면 이어서 진행한다. */
  private update(next: Game, now: number): void {
    this.apply(next, now);
    this.apply(advance(this.game, now, this.pending !== null), now);
    this.schedule(now);
  }

  private apply(next: Game, now: number): void {
    const phaseChanged = next.phase !== this.game.phase;
    this.game = next;
    if (!phaseChanged) return;
    if (next.phase.name !== PhaseName.Drawing) this.pending = null;
    this.announcePhase(now);
  }

  private schedule(now: number): void {
    clearTimeout(this.timer);
    const deadline = nextDeadline(this.game, now, this.pending !== null);
    if (deadline === null) return;
    this.timer = setTimeout(
      () => this.update(this.game, Date.now()),
      deadline - now,
    );
  }

  private announcePhase(now: number): void {
    const { game } = this;
    const turn = currentTurn(game);
    switch (game.phase.name) {
      case PhaseName.Drawing:
        return this.send({
          type: ServerMessageType.TurnStarted,
          turnId: turn.id,
          turnNumber: game.turnIndex + 1,
          word: turn.word.text,
          endsAt: game.phase.endsAt,
          serverNow: now,
        });
      case PhaseName.Result:
        return this.send({
          type: ServerMessageType.TurnEnded,
          turnId: turn.id,
          outcome: turn.outcome!,
          score: scoreOf(game),
        });
      case PhaseName.Ended:
        return this.send({
          type: ServerMessageType.GameEnded,
          score: scoreOf(game),
          turns: game.turns.map(({ word, outcome, guesses }) => ({
            word: word.text,
            outcome: outcome!,
            guesses: [...guesses],
          })),
        });
    }
  }
}
