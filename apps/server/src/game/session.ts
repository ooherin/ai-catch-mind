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

export class GameSession {
  private game: Game;
  private timer: NodeJS.Timeout | undefined;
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

  beginGuess(turnId: string, seq: number): boolean {
    if (this.pending || !canDraw(this.game, turnId, Date.now())) return false;
    this.pending = { turnId, seq };
    this.send({ type: ServerMessageType.AiThinking, turnId, seq });
    return true;
  }

  finishGuess(
    turnId: string,
    seq: number,
    result: (Guess & { monologue: string }) | null,
  ): void {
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

  stop(): void {
    clearTimeout(this.timer);
    this.pending = null;
  }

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
