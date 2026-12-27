# 하나의 개념은 하나의 단어로

하나의 개념은 코드 전체에서 하나의 단어로만 표현한다. 이름을 새로 짓기 전에 같은 개념을 가리키는 단어가 이미 있는지 찾아보고, 있으면 그 단어를 쓴다. 이름을 바꿀 때는 타입, 변수, 함수, 테스트에 남은 옛 단어도 함께 바꾼다.

예를 들어 문제 하나와 그 진행 상태는 `Turn`으로 표현한다. `Phase` 같은 다른 단어를 섞어 쓰지 않는다.

```ts
type TurnState = { name: 'drawing'; endsAt: number };

function moveToNextTurnStateIfDue(game: Game, now: number): Game;
```
