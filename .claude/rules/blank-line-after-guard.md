# 조기 종료 뒤 띄우기

`return`, `throw`, `continue`, `break`로 끝나는 `if` 뒤에는 한 줄 띄운다. 먼저 걸러내는 조건과 본래 할 일이 눈에 바로 구분된다. `pnpm lint --fix`로 자동으로 고칠 수 있다.

```ts
if (turns.length === 0) throw new Error('문제가 하나 이상 필요합니다.');

return { turns, turnIndex: 0 };
```

조기 종료가 이어질 때는 서로 붙여 써도 되고, 마지막 것 뒤에만 띄우면 된다.
