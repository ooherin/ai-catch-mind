import { AI_TIMEOUT_MS } from '@ai-catch-mind/shared';
import type { GameSession } from '../game/session';
import type { RequestGuess } from './request-guess';

export interface Snapshot {
  turnId: string;
  seq: number;
  image: string;
}

export class GuessRunner {
  private latestSnapshot: Snapshot | null = null;
  private controller: AbortController | null = null;
  private firstGuessTimer: NodeJS.Timeout | undefined;

  constructor(
    private session: GameSession,
    private requestGuess: RequestGuess,
  ) {}

  receive(snapshot: Snapshot): void {
    this.latestSnapshot = snapshot;
    this.session.receiveDrawing(snapshot.turnId);
    this.runLatest();
  }

  cancel(): void {
    clearTimeout(this.firstGuessTimer);
    this.latestSnapshot = null;
    this.controller?.abort();
  }

  private runLatest(): void {
    const snapshot = this.latestSnapshot;
    if (!snapshot) return;

    const msUntilFirstGuess = this.session.msUntilFirstGuess();
    if (msUntilFirstGuess > 0) return this.runLatestAfter(msUntilFirstGuess);
    if (!this.session.canBeginGuess(snapshot.turnId)) return;

    this.latestSnapshot = null;
    void this.run(snapshot);
  }

  private runLatestAfter(delayMs: number): void {
    clearTimeout(this.firstGuessTimer);
    this.firstGuessTimer = setTimeout(() => this.runLatest(), delayMs);
  }

  private async run({ turnId, seq, image }: Snapshot): Promise<void> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
    this.controller = controller;
    this.session.beginGuess(turnId, seq);

    const guess = await this.requestGuess({
      image,
      guesses: this.session.guesses,
      signal: controller.signal,
    }).catch((error: unknown) => {
      if (this.session.isWaitingFor(turnId, seq))
        console.error('AI 호출 실패:', error);

      return null;
    });

    clearTimeout(timer);
    this.session.finishGuess(turnId, seq, guess);
    this.runLatest();
  }
}
