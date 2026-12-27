# readonly 쓰지 않기

타입의 속성, 배열, 함수 인자, 클래스 필드에 `readonly`를 붙이지 않는다. 막아주는 실수에 비해 코드가 읽기 어려워진다. 대신 받은 값을 직접 고치지 않고 새 값을 만들어 돌려준다.

```ts
export interface Turn {
  id: string;
  guesses: string[];
}
```

여러 곳이 함께 쓰는 최상위 상수 목록에는 붙여도 된다. 한 곳에서 `sort`나 `splice`로 고치면 다른 곳까지 영향을 받기 때문이다.

```ts
export const WORDS: readonly string[] = ['고양이', '토끼'];
```
