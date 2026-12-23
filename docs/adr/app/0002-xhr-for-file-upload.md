# 0002. 사진은 fetch 대신 XMLHttpRequest로 올린다

- 상태: 확정
- 날짜: 2026-12-08

## 배경

Expo SDK 58은 전역 `fetch`를 `expo/fetch`로 바꾼다. 이 `fetch`는 React Native 방식의 파일 항목(`{ uri, name, type }`)을 보내지 못해, 사진 분석 요청이 서버에 닿기 전에 실패했다. bun 테스트는 bun의 `fetch`를 써서 이 문제를 잡지 못했고, Galaxy 실기기에서 발견했다.

## 결정

파일을 올리는 요청은 `XMLHttpRequest`를 감싼 `app/services/xhrFetch.ts`로 보낸다. 나머지 요청은 전역 `fetch`를 그대로 쓴다.

## 검토한 다른 방법

- axios 쓰기: 예전 업로드가 됐던 것도 axios가 안에서 `XMLHttpRequest`를 쓰기 때문이다. 이 일 하나를 위해 의존성을 둘 이유가 없어 지웠다.

## 결과

- 업로드를 새로 만들 때 전역 `fetch`를 쓰면 같은 문제를 겪는다.
- 업로드가 바뀌면 단위 테스트만 믿지 않고 실기기에서 확인한다.
- `expo/fetch`가 이 파일 항목을 지원하면 다시 검토한다.
