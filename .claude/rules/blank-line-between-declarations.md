# 선언 사이 띄우기

파일 최상위에서 다른 객체나 타입의 선언이 시작되면 바로 위 선언과 반드시 한 줄 띄운다. `pnpm lint --fix`로 자동으로 고칠 수 있다.

```ts
export type ClientMessage = z.infer<typeof clientMessageSchema>;

export type ServerMessage = z.infer<typeof serverMessageSchema>;
```
