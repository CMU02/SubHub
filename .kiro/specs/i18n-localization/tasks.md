# 구현 작업 목록

- [x] 1. 번역 리소스 파일 생성

  - 3개 언어(영어, 한국어, 일본어)의 JSON 번역 파일 생성
  - 모든 파일이 동일한 키 구조를 가지도록 작성
  - _요구사항: 2.1, 2.2, 4.1, 4.2, 4.4_

- [x] 1.1 영어 번역 리소스 파일 생성

  - `locales/en.json` 파일 생성
  - 공통, 인증, 대시보드, 구독 추가, 권한, 설정, 구독 상세 섹션 포함
  - 플레이스홀더 변수는 {{variableName}} 형식 사용
  - _요구사항: 2.2, 4.4_

- [x] 1.2 한국어 번역 리소스 파일 생성

  - `locales/ko.json` 파일 생성
  - en.json과 동일한 키 구조로 한국어 번역 작성
  - 자연스러운 한국어 표현 사용
  - _요구사항: 2.1, 2.2_

- [x] 1.3 일본어 번역 리소스 파일 생성

  - `locales/ja.json` 파일 생성
  - en.json과 동일한 키 구조로 일본어 번역 작성
  - 자연스러운 일본어 표현 사용
  - _요구사항: 2.1, 2.2_

- [x] 1.4 번역 리소스 인덱스 파일 생성

  - `locales/index.ts` 파일 생성
  - 모든 번역 파일을 import하고 export
  - TypeScript 타입 정의 포함
  - _요구사항: 4.1, 4.2_

- [x] 2. LocalizationProvider 컨텍스트 구현

  - 다국어 상태 관리 및 번역 함수 제공
  - AsyncStorage를 통한 언어 설정 영속화
  - _요구사항: 1.1, 1.2, 1.3, 3.4, 3.5_

- [x] 2.1 LocalizationProvider 컴포넌트 생성

  - `context/LocalizationProvider.tsx` 파일 생성
  - LocalizationContext 정의
  - expo-localization의 getLocales() 사용하여 기기 언어 감지
  - 지원하지 않는 언어는 영어로 폴백
  - _요구사항: 1.1, 1.2, 1.3_

- [x] 2.2 언어 변경 및 영속화 기능 구현

  - changeLanguage 함수 구현
  - AsyncStorage에 언어 설정 저장 (@subhub_locale_preference 키 사용)
  - 앱 재시작 시 저장된 언어 설정 로드
  - _요구사항: 3.3, 3.4, 3.5_

- [x] 2.3 번역 함수(t) 구현

  - 중첩된 키 경로 지원 (예: 'auth.loginScreen.welcome')
  - {{variableName}} 플레이스홀더 치환 기능
  - 번역 키 누락 시 영어로 폴백
  - 개발 모드에서 누락된 키 경고 출력
  - _요구사항: 2.3, 2.4, 2.5_

- [x] 3. useTranslation 커스텀 훅 구현

  - LocalizationContext 접근을 위한 편의 훅 생성
  - _요구사항: 2.3_

- [x] 3.1 useTranslation 훅 파일 생성

  - `hooks/useTranslation.ts` 파일 생성
  - LocalizationContext를 사용하는 커스텀 훅 구현
  - t, locale, changeLanguage 반환
  - _요구사항: 2.3_

- [x] 4. App.tsx에 LocalizationProvider 통합

  - 기존 Provider 계층 구조에 LocalizationProvider 추가
  - ThemeProvider 상위에 배치
  - _요구사항: 1.1, 1.4_

- [x] 4.1 App.tsx 수정

  - LocalizationProvider를 Provider 체인에 추가
  - SafeAreaProvider와 ThemeProvider 사이에 배치
  - _요구사항: 1.1, 1.4_

- [x] 5. 기존 화면에 번역 적용

  - 하드코딩된 텍스트를 번역 키로 교체
  - useTranslation 훅 사용
  - _요구사항: 2.3, 5.4_

- [x] 5.1 LoginScreen에 번역 적용

  - `screens/LoginScreen.tsx` 수정
  - 환영 메시지, 로그인 버튼, 약관 링크 등 번역 적용
  - _요구사항: 2.3_

- [x] 5.2 Home 화면에 번역 적용

  - `screens/Home.tsx` 수정
  - 대시보드 제목, 총 비용, 다음 결제일, 빈 상태 메시지 등 번역 적용
  - 동적 값(금액, 날짜)은 플레이스홀더 사용
  - _요구사항: 2.3, 2.4, 5.1, 5.2, 5.3_

- [x] 5.3 AddSubscription 화면에 번역 적용

  - `screens/AddSubscription.tsx` 수정
  - 제목, 버튼 텍스트, OCR 상태 메시지 등 번역 적용
  - _요구사항: 2.3, 2.4_

- [x] 5.4 ChooseSubscriptionSource 화면에 번역 적용

  - `screens/ChooseSubscriptionSource.tsx` 수정
  - 옵션 카드 텍스트 번역 적용
  - _요구사항: 2.3_

- [x] 5.5 CameraCapture 화면에 번역 적용

  - `screens/CameraCapture.tsx` 수정
  - 권한 요청 메시지, 버튼 텍스트 등 번역 적용
  - 앱 이름 플레이스홀더 사용
  - _요구사항: 2.3, 2.4_

- [x] 5.6 Settings 화면에 번역 적용

  - `screens/Settings.tsx` 수정
  - 설정 항목 레이블 번역 적용
  - _요구사항: 2.3_

- [x] 6. LanguageSelector 컴포넌트 구현

  - 언어 선택 UI 컴포넌트 생성
  - _요구사항: 3.1, 3.2, 3.3_

- [x] 6.1 LanguageSelector 컴포넌트 생성

  - `components/LanguageSelector.tsx` 파일 생성
  - 영어, 한국어, 일본어 선택 옵션 표시
  - 현재 선택된 언어 표시
  - 언어 변경 시 changeLanguage 호출
  - _요구사항: 3.1, 3.2, 3.3_

- [x] 7. Settings 화면에 언어 선택 기능 추가

  - LanguageSelector 컴포넌트를 Settings 화면에 통합
  - _요구사항: 3.1_

- [x] 7.1 Settings 화면에 LanguageSelector 추가

  - `screens/Settings.tsx` 수정
  - 언어 설정 섹션에 LanguageSelector 컴포넌트 배치
  - _요구사항: 3.1_

- [x] 8. 공통 컴포넌트에 번역 적용

  - 재사용 가능한 컴포넌트의 텍스트 번역
  - _요구사항: 2.3_

- [x] 8.1 EmptyState 컴포넌트에 번역 적용

  - `components/EmptyState.tsx` 수정
  - 빈 상태 메시지를 props로 받거나 기본 번역 사용
  - _요구사항: 2.3_

- [x] 8.2 Toast 컴포넌트에 번역 적용

  - `components/Toast.tsx` 수정
  - 성공/오류 메시지 번역 지원
  - _요구사항: 2.3_

- [x] 8.3 AgreementModal 컴포넌트에 번역 적용

  - `components/AgreementModal.tsx` 수정
  - 약관 동의 관련 텍스트 번역 적용
  - _요구사항: 2.3_

- [ ] 9. 번역 리소스 검증 테스트 작성

  - 모든 언어 파일이 동일한 키 구조를 가지는지 검증
  - _요구사항: 4.3_

- [ ] 9.1 번역 키 일관성 테스트 작성

  - `__tests__/translations.test.ts` 파일 생성
  - en.json, ko.json, ja.json의 키 구조 비교 테스트
  - _요구사항: 4.3_

- [ ] 10. useTranslation 훅 단위 테스트 작성

  - 번역 함수의 동작 검증
  - _요구사항: 2.3, 2.4, 2.5_

- [ ] 10.1 번역 키 조회 테스트

  - `__tests__/useTranslation.test.ts` 파일 생성
  - 올바른 번역 반환 테스트
  - 플레이스홀더 치환 테스트
  - 폴백 메커니즘 테스트
  - _요구사항: 2.3, 2.4, 2.5_

- [ ] 11. LocalizationProvider 통합 테스트 작성

  - 언어 변경 시 UI 업데이트 검증
  - _요구사항: 3.3_

- [ ] 11.1 언어 변경 통합 테스트
  - `__tests__/LocalizationProvider.test.tsx` 파일 생성
  - 언어 변경 시 전체 UI 업데이트 테스트
  - AsyncStorage 영속화 테스트
  - _요구사항: 3.3, 3.4, 3.5_
