/** 한 판의 문제 수 */
export const TURNS_PER_GAME = 5;

/** 문제마다 그릴 수 있는 시간 */
export const TURN_DURATION_MS = 15_000;

/** 15초가 끝난 뒤, 이미 보낸 그림의 응답을 기다리는 최대 시간 */
export const JUDGE_GRACE_MS = 2_000;

/** 문제 사이에 결과를 보여주는 시간 */
export const TURN_RESULT_MS = 2_000;

/** 스냅샷을 보내는 최소 간격 */
export const SNAPSHOT_INTERVAL_MS = 2_000;

/** 스냅샷 한 변의 픽셀 수 */
export const SNAPSHOT_SIZE_PX = 512;

/** 스냅샷 base64 문자열의 최대 길이. 약 384KB 크기의 PNG에 해당한다. */
export const SNAPSHOT_MAX_BASE64_LENGTH = 512 * 1024;
