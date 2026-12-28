/** 한 판의 문제 수 */
export const TURNS_PER_GAME = 5;

/** 문제마다 그릴 수 있는 시간 */
export const DRAWING_DURATION_MS = 30_000;

/** 그리기가 끝난 뒤 AI가 더 답할 수 있는 시간 */
export const AI_ANSWER_EXTRA_MS = 3_000;

/** 문제 사이에 결과를 보여주는 시간 */
export const TURN_RESULT_MS = 2_000;

export const CORRECT_RESULT_MS = 1_500;

/** 스냅샷 한 변의 픽셀 수 */
export const SNAPSHOT_SIZE_PX = 512;

/** 스냅샷 base64 문자열의 최대 길이. 약 384KB 크기의 PNG에 해당한다. */
export const SNAPSHOT_MAX_BASE64_LENGTH = 512 * 1024;

export const PAUSE_BEFORE_GUESS_MS = 3_000;

export const FIRST_GUESS_MS = 15_000;

export const GUESS_INTERVAL_MS = 7_000;

export const MAX_GUESSES_PER_TURN = 3;

export const AI_TIMEOUT_MS = 4_000;

export const WEB_SOCKET_PATH = '/ws';
