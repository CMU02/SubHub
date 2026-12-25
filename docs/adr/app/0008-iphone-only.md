# 0008. 첫 App Store 출시는 iPhone만 지원한다

- 상태: 확정
- 날짜: 2026-12-25

## 배경

앱 설정은 iPad 지원(`supportsTablet: true`)이었지만, iPad용 화면은 설계하지 않았고(`DESIGN.md`의 "Unresolved: tablet layouts") 확인한 적도 없다. iPad를 지원하면 iPad 스크린샷도 내야 하고, 심사도 iPad 화면을 기준으로 받는다.

## 결정

`app/app.json`의 `ios.supportsTablet`을 `false`로 두고 iPhone 앱으로만 출시한다.

## 검토한 다른 방법

- iPad 지원을 켠 채 출시하기: 확인하지 않은 화면을 내놓게 된다. 한번 지원해서 출시한 기기는 다음 버전에서 빼기 어렵다.
- iPad 화면까지 만든 뒤 출시하기: 첫 출시가 늦어진다.

## 결과

- iPad 사용자는 iPhone 크기 화면으로 앱을 쓸 수 있다. 심사에서 iPad로 열어 볼 수 있으니 그 상태에서도 동작해야 한다.
- iPad를 지원하려면 화면을 먼저 설계한 뒤 이 결정을 새 ADR로 바꾼다.
- Android 태블릿 설정은 바꾸지 않는다.
