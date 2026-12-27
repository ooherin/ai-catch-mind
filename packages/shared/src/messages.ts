import { z } from 'zod';
import { SNAPSHOT_MAX_BASE64_LENGTH, TURNS_PER_GAME } from './constants';
import {
  ClientMessageType,
  ErrorCode,
  ServerMessageType,
  TurnOutcome,
} from './message-types';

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

/** 브라우저 → 서버 */
export const clientMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal(ClientMessageType.GameStart) }),
  z.object({
    type: z.literal(ClientMessageType.DrawingSnapshot),
    turnId: id,
    seq,
    image: pngBase64,
  }),
  z.object({ type: z.literal(ClientMessageType.TurnSkip), turnId: id }),
]);

/** 서버 → 브라우저 */
export const serverMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal(ServerMessageType.GameStarted),
    gameId: id,
    totalTurns: z.int().positive(),
  }),
  z.object({
    type: z.literal(ServerMessageType.TurnStarted),
    turnId: id,
    turnNumber: z.int().min(1).max(TURNS_PER_GAME),
    word: z.string().min(1),
    endsAt: timestamp,
    serverNow: timestamp,
  }),
  z.object({ type: z.literal(ServerMessageType.AiThinking), turnId: id, seq }),
  z.object({
    type: z.literal(ServerMessageType.AiGuess),
    turnId: id,
    seq,
    guess: z.string(),
    monologue: z.string(),
    correct: z.boolean(),
    containsText: z.boolean(),
  }),
  z.object({
    type: z.literal(ServerMessageType.TurnEnded),
    turnId: id,
    outcome: z.enum(TurnOutcome),
    score,
  }),
  z.object({
    type: z.literal(ServerMessageType.GameEnded),
    score,
    turns: z.array(
      z.object({
        word: z.string().min(1),
        outcome: z.enum(TurnOutcome),
        guesses: z.array(z.string()),
      }),
    ),
  }),
  z.object({
    type: z.literal(ServerMessageType.Error),
    code: z.enum(ErrorCode),
    message: z.string(),
  }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;
export type ServerMessage = z.infer<typeof serverMessageSchema>;
