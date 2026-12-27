# 주석 추가 금지

코드에 주석을 추가하지 않는다. 설명이 필요하면 이름을 더 분명하게 짓거나 함수를 나눈다.

규칙이 생기기 전에 있던 주석은 `eslint-suppressions.json`에 예외로 기록되어 있다. 새 예외는 추가하지 않는다. 기존 주석을 지웠으면 `pnpm lint --prune-suppressions`로 예외도 지운다.
