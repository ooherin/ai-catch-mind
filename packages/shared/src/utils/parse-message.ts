import type { z } from 'zod';
import {
  clientMessageSchema,
  serverMessageSchema,
  type ClientMessage,
  type ServerMessage,
} from '../messages/schema';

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
