# 느낌표로 값이 있다고 단정하지 않기

`turn.outcome!`처럼 느낌표(`!`)로 `null`이나 `undefined`를 지우지 않는다. 타입 검사만 통과할 뿐, 값이 없으면 실행 중에 문제가 생긴다. 값을 검사해서 있을 때만 쓴다.

```ts
if (!turn.outcome) return;

send({ outcome: turn.outcome });
```

값이 없으면 안 되는 곳에서는 바로 오류를 던진다.

```ts
const turn = game.turns[game.turnIndex];
if (!turn) throw new Error('현재 문제가 없습니다.');

return turn;
```
