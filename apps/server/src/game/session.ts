import { randomUUID } from 'node:crypto';
import {
  ServerMessageType,
  TURNS_PER_GAME,
  exhaustiveCheck,
  type ServerMessage,
} from '@ai-catch-mind/shared';
import {
  moveToNextTurnStateIfDue,
  judgeGuess,
  markDrawingReceived,
  markGuessBegun,
  msUntilFirstGuess,
  canBeginGuess,
  createGame,
  currentTurn,
  scoreOf,
  skipTurn,
} from './game';
import {
  GuessDecisionType,
  IgnoredReason,
  TurnStateName,
  type AiGuess,
  type Game,
} from './game-type';
import { pickWords } from './pick-words';

export class GameSession {
  private game: Game;
  private timer: NodeJS.Timeout | undefined;
  private pendingGuess: { turnId: string; seq: number } | null = null;

  constructor(
    private send: (message: ServerMessage) => void,
    words: string[] = pickWords(TURNS_PER_GAME),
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
    this.announceTurnState(now);
    this.schedule(now);
  }

  get guesses(): string[] {
    return currentTurn(this.game).guesses;
  }

  skip(turnId: string): void {
    const now = Date.now();
    this.update(skipTurn(this.game, turnId, now), now);
  }

  receiveDrawing(turnId: string): void {
    this.game = markDrawingReceived(this.game, turnId);
  }

  msUntilFirstGuess(): number {
    return msUntilFirstGuess(this.game, Date.now());
  }

  canBeginGuess(turnId: string): boolean {
    return !this.pendingGuess && canBeginGuess(this.game, turnId, Date.now());
  }

  beginGuess(turnId: string, seq: number): void {
    if (!this.canBeginGuess(turnId)) return;

    this.game = markGuessBegun(this.game, Date.now());
    this.pendingGuess = { turnId, seq };
    this.send({ type: ServerMessageType.AiThinking, turnId, seq });
  }

  isWaitingFor(turnId: string, seq: number): boolean {
    return (
      this.pendingGuess?.turnId === turnId && this.pendingGuess.seq === seq
    );
  }

  finishGuess(turnId: string, seq: number, result: AiGuess | null): void {
    if (!this.isWaitingFor(turnId, seq)) return;

    this.pendingGuess = null;

    if (!result) return;

    const now = Date.now();
    const { game, decision } = judgeGuess(this.game, turnId, result, now);
    const isTimeout =
      decision.type === GuessDecisionType.Ignored &&
      decision.reason === IgnoredReason.Timeout;

    if (isTimeout) return;

    this.send({
      type: ServerMessageType.AiGuess,
      turnId,
      seq,
      guess: result.text,
      monologue: result.monologue,
      correct: decision.type === GuessDecisionType.Correct,
      containsText: result.containsText,
    });
    this.update(game, now);
  }

  stop(): void {
    clearTimeout(this.timer);
    this.pendingGuess = null;
  }

  private update(next: Game, now: number): void {
    this.replaceGame(next, now);
    this.replaceGame(moveToNextTurnStateIfDue(this.game, now), now);
    this.schedule(now);
  }

  private replaceGame(next: Game, now: number): void {
    const turnStateChanged = next.turnState !== this.game.turnState;
    this.game = next;
    if (!turnStateChanged) return;

    if (next.turnState.name !== TurnStateName.Drawing) this.pendingGuess = null;
    this.announceTurnState(now);
  }

  private schedule(now: number): void {
    clearTimeout(this.timer);
    const { turnState } = this.game;
    if (turnState.name === TurnStateName.GameEnded) return;

    this.timer = setTimeout(
      () => this.update(this.game, Date.now()),
      turnState.endsAt - now,
    );
  }

  private announceTurnState(now: number): void {
    const { game } = this;
    const turn = currentTurn(game);
    switch (game.turnState.name) {
      case TurnStateName.Drawing:
        return this.send({
          type: ServerMessageType.TurnStarted,
          turnId: turn.id,
          turnNumber: game.turnIndex + 1,
          word: turn.word,
          drawingEndsAt: game.turnState.drawingEndsAt,
          serverNow: now,
        });
      case TurnStateName.Result:
        if (!turn.outcome) return;

        return this.send({
          type: ServerMessageType.TurnEnded,
          turnId: turn.id,
          outcome: turn.outcome,
          score: scoreOf(game),
        });
      case TurnStateName.GameEnded:
        return this.send({
          type: ServerMessageType.GameEnded,
          score: scoreOf(game),
          turns: game.turns.flatMap(({ word, outcome, guesses }) =>
            outcome ? [{ word, outcome, guesses }] : [],
          ),
        });
      default:
        return exhaustiveCheck(game.turnState);
    }
  }
}
