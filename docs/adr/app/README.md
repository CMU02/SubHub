# ADR · 앱

`app/`(Expo · React Native)에 대한 결정.

| 번호 | 결정 | 상태 | 날짜 |
|---|---|---|---|
| [0001](0001-sentry-errors-only.md) | Sentry는 릴리스 빌드의 오류만 모은다 | 확정 | 2026-11-26 |
| [0002](0002-xhr-for-file-upload.md) | 사진은 fetch 대신 XMLHttpRequest로 올린다 | 확정 | 2026-12-08 |
| [0003](0003-payment-blocks-home.md) | 홈은 노선도 대신 날짜별 결제 블록으로 보여 준다 | 대체됨 (→ 0007) | 2026-12-23 |
| [0004](0004-platform-specific-tab-bar.md) | 하단 탭은 iOS와 Android에서 따로 만든다 | 확정 | 2026-12-23 |
| [0005](0005-on-device-data-without-account.md) | 계정 없이 구독 데이터는 기기에만 둔다 | 확정 | 2026-11-24 |
| [0006](0006-keep-brand-assets-and-typeface.md) | 디자인을 바꿔도 로고·민트색·Paperlogy는 유지한다 | 확정 | 2026-11-24 |
| [0007](0007-payment-board-home.md) | 홈은 한 달 구독료를 한 판에 놓고 금액만큼 나눠 보여 준다 | 대체됨 (→ 0009) | 2026-12-24 |
| [0008](0008-iphone-only.md) | 첫 App Store 출시는 iPhone만 지원한다 | 확정 | 2026-12-25 |
| [0009](0009-icon-grid-home.md) | 홈은 구독마다 같은 크기의 아이콘으로 보여 준다 | 확정 | 2026-12-25 |
| [0010](0010-non-personalized-ads-on-ios.md) | iOS에서는 맞춤이 아닌 광고만 요청한다 | 확정 | 2026-12-25 |

쓰는 법은 [ADR 안내](../README.md)를 본다.
