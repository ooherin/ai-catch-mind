import { z } from 'zod';
import { SNAPSHOT_MAX_BASE64_LENGTH, TURNS_PER_GAME } from './constants';

const id = z.string().min(1).max(64);
const seq = z.int().positive();
const score = z.int().min(0).max(TURNS_PER_GAME);
const timestamp = z.int().positive();

/** PNG 파일은 항상 같은 8바이트로 시작하므로 base64의 앞부분도 항상 같다. */
const PNG_BASE64_PREFIX = 'iVBORw0KGgo';

const pngBase64 = z
  .string()
  .max(SNAPSHOT_MAX_BASE64_LENGTH)
  .startsWith(PNG_BASE64_PREFIX)
  .regex(/^[A-Za-z0-9+/]+={0,2}$/);

export const turnOutcomeSchema = z.enum(['correct', 'timeout', 'skipped']);

/** 브라우저 → 서버 */
export const clientMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('game.start') }),
  z.object({
    type: z.literal('drawing.snapshot'),
    turnId: id,
    seq,
    image: pngBase64,
  }),
  z.object({ type: z.literal('turn.skip'), turnId: id }),
]);

/** 서버 → 브라우저 */
export const serverMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('game.started'),
    gameId: id,
    totalTurns: z.int().positive(),
  }),
  z.object({
    type: z.literal('turn.started'),
    turnId: id,
    turnNumber: z.int().min(1).max(TURNS_PER_GAME),
    word: z.string().min(1),
    endsAt: timestamp,
    serverNow: timestamp,
  }),
  z.object({ type: z.literal('ai.thinking'), turnId: id, seq }),
  z.object({
    type: z.literal('ai.guess'),
    turnId: id,
    seq,
    guess: z.string(),
    monologue: z.string(),
    correct: z.boolean(),
    containsText: z.boolean(),
  }),
  z.object({
    type: z.literal('turn.ended'),
    turnId: id,
    outcome: turnOutcomeSchema,
    score,
  }),
  z.object({
    type: z.literal('game.ended'),
    score,
    turns: z.array(
      z.object({
        word: z.string().min(1),
        outcome: turnOutcomeSchema,
        guesses: z.array(z.string()),
      }),
    ),
  }),
  z.object({
    type: z.literal('error'),
    code: z.enum(['invalid_message', 'ai_unavailable', 'internal']),
    message: z.string(),
  }),
]);

export type TurnOutcome = z.infer<typeof turnOutcomeSchema>;
export type ClientMessage = z.infer<typeof clientMessageSchema>;
export type ServerMessage = z.infer<typeof serverMessageSchema>;

/**
 * WebSocket으로 받은 문자열을 검사한다.
 * 잘못된 입력은 정상적인 상황이므로 예외를 던지지 않고 null을 돌려준다.
 */
function parseWith<T>(schema: z.ZodType<T>, raw: string): T | null {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  const result = schema.safeParse(json);
  return result.success ? result.data : null;
}

export const parseClientMessage = (raw: string): ClientMessage | null =>
  parseWith(clientMessageSchema, raw);

export const parseServerMessage = (raw: string): ServerMessage | null =>
  parseWith(serverMessageSchema, raw);
