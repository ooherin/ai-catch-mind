export function exhaustiveCheck(value: never): never {
  throw new Error(`처리하지 않은 값입니다: ${JSON.stringify(value)}`);
}
