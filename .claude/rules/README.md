# 컨벤션

규칙 하나를 파일 하나로 쌓는다. 코드를 쓰기 전에 아래 규칙을 모두 따른다.

| 규칙                                                             | 자동 검사                                  |
| ---------------------------------------------------------------- | ------------------------------------------ |
| [주석 추가 금지](./no-comments.md)                               | `local/no-comments`                        |
| [선언 사이 띄우기](./blank-line-between-declarations.md)         | `local/blank-line-between-shapes`          |
| [하나의 개념은 하나의 단어로](./one-word-per-concept.md)         | 없음                                       |
| [switch는 exhaustiveCheck로 끝내기](./exhaustive-switch.md)      | `local/exhaustive-switch`                  |
| [readonly 쓰지 않기](./no-readonly.md)                           | `local/no-readonly`                        |
| [조기 종료 뒤 띄우기](./blank-line-after-guard.md)               | `local/blank-line-after-guard`             |
| [느낌표로 값이 있다고 단정하지 않기](./no-non-null-assertion.md) | `@typescript-eslint/no-non-null-assertion` |

## 규칙 추가하기

1. 이 폴더에 규칙 파일을 만들고 위 표에 한 줄 추가한다.
2. 코드로 검사할 수 있으면 `packages/eslint-plugin`에 규칙을 만들고 `eslint.config.js`에서 켠다.
3. 검사할 수 없으면 자동 검사 칸에 `없음`이라고 적는다.
