# 0010. iOS에서는 맞춤이 아닌 광고만 요청한다

- 상태: 확정
- 날짜: 2026-12-25

## 배경

App Store에 내려면 앱이 수집하는 데이터와 추적 여부를 답해야 한다. Apple은 앱에 넣은 광고 SDK가 우리 앱의 데이터를 다른 회사 앱의 데이터와 합쳐 맞춤 광고에 쓰는 것도 추적으로 본다. 앱은 추적 허용(ATT)을 묻지 않아 광고 식별자(IDFA)를 받지 않지만, AdMob SDK의 개인정보 명세는 기기 ID를 추적용으로 표시한다.

## 결정

iOS의 모든 광고 요청(홈 배너, 보상형 전면)에 `requestNonPersonalizedAdsOnly: true`를 넣는다(`app/services/adRequest.ts`). App Store에는 "추적하지 않음"으로 답한다. Android 요청은 바꾸지 않는다.

## 검토한 다른 방법

- 추적 허용 창을 띄우고 맞춤 광고 받기: 첫 실행에 창이 하나 늘고, "가입 없이 기기에만 저장"한다는 앱의 약속과 어울리지 않는다.
- 허용 창 없이 지금처럼 요청하기: "추적하지 않음"이라는 답의 근거가 약하다.
- 게시자 자체 ID(first-party ID)도 끄기: react-native-google-mobile-ads 17.4.0의 `setPublisherFirstPartyIdEnabled`와 `publisherPrivacyPersonalizationState`는 아직 네이티브에 연결되지 않아 불러도 아무 일도 하지 않는다. 연결되면 다시 본다.

## 결과

- iOS 광고 수익이 줄 수 있다.
- 새 광고 자리를 만들면 `adRequestOptions`를 함께 넣어야 한다.
- 맞춤 광고로 바꾸려면 추적 허용 창을 넣고 App Store의 답도 함께 바꿔야 한다.
