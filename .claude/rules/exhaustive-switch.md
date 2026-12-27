# switch는 exhaustiveCheck로 끝내기

`switch`에는 `default`를 두고 `@ai-catch-mind/shared`의 `exhaustiveCheck`를 호출한다. 상태를 새로 추가하고 `case`를 빠뜨리면 타입 검사에서 바로 드러난다.

```ts
switch (game.turnState.name) {
  case TurnStateName.Drawing:
    return game.turnState.endsAt;
  case TurnStateName.Result:
    return game.turnState.nextAt;
  case TurnStateName.GameEnded:
    return null;
  default:
    return exhaustiveCheck(game.turnState);
}
```

값의 종류가 정해져 있지 않은 `string`이나 `number`는 `switch` 대신 `if`로 나눈다.
