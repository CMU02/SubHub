# Implementation Plan

- [ ] 1. 타입 정의 및 기본 구조 설정 (예상 시간: 2시간)

  - Currency 타입 및 UserSettings 인터페이스 정의
  - ExchangeRates 인터페이스 정의
  - AsyncStorage 키 상수 정의
  - 산출물: types/Currency.ts, types/UserSettings.ts, types/ExchangeRate.ts
  - _Requirements: 6.1, 6.3, 6.4, 6.5_

- [ ] 2. CurrencyConverter 유틸리티 구현
- [ ] 2.1 기본 변환 로직 구현 (예상 시간: 3시간)

  - convert() 함수 구현 (금액, 원본 통화, 대상 통화, 환율)
  - 동일 통화 처리 (항등 속성)
  - 0 또는 음수 입력 처리
  - 소수점 둘째 자리 반올림
  - 산출물: utils/currencyConverter.ts
  - _Requirements: 3.1, 3.2, 3.4, 3.5_

- [ ]\* 2.2 Property test: 통화 변환 기본 속성 (예상 시간: 2시간)

  - **Property 3: 통화 변환 기본 속성**
  - **Validates: Requirements 3.1, 3.2, 3.4**
  - fast-check를 사용하여 임의의 금액, 통화, 환율 생성
  - 변환 결과가 0 이상, 소수점 둘째 자리까지, 동일 통화 시 원본 금액 반환 검증
  - 산출물: **tests**/currencyConverter.property.test.ts

- [ ]\* 2.3 Property test: 통화 변환 항등 속성 (예상 시간: 1시간)

  - **Property 4: 통화 변환 항등 속성**
  - **Validates: Requirements 3.2**
  - 동일 통화로 변환 시 원본 금액 반환 검증
  - 산출물: **tests**/currencyConverter.property.test.ts

- [ ] 2.4 통화 포맷팅 함수 구현 (예상 시간: 3시간)

  - getCurrencySymbol() 함수 구현
  - getDecimalPlaces() 함수 구현
  - formatAmount() 함수 구현 (통화 기호, 천 단위 구분, 소수점 처리)
  - 산출물: utils/currencyConverter.ts
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [ ]\* 2.5 Property test: 통화 포맷팅 규칙 (예상 시간: 2시간)

  - **Property 6: 통화 포맷팅 - KRW**
  - **Property 7: 통화 포맷팅 - USD**
  - **Property 8: 통화 포맷팅 - JPY**
  - **Property 9: 통화 기호 위치 일관성**
  - **Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5**
  - 각 통화별 포맷팅 규칙 검증 (기호, 소수점, 천 단위 구분)
  - 산출물: **tests**/currencyConverter.property.test.ts

- [ ] 3. ExchangeRateService 구현
- [ ] 3.1 캐시 관리 함수 구현 (예상 시간: 3시간)

  - getCachedRates() 함수 구현 (AsyncStorage에서 읽기)
  - saveCachedRates() 함수 구현 (AsyncStorage에 저장)
  - isCacheExpired() 함수 구현 (24시간 만료 체크)
  - 산출물: services/exchangeRateService.ts
  - _Requirements: 2.2, 2.3, 2.4, 6.3, 6.4_

- [ ]\* 3.2 Property test: 캐시 만료 판단 일관성 (예상 시간: 1시간)

  - **Property 2: 캐시 만료 판단 일관성**
  - **Validates: Requirements 2.3, 2.4**
  - 임의의 타임스탬프에 대해 24시간 기준 만료 여부 검증
  - 산출물: **tests**/exchangeRateService.property.test.ts

- [ ] 3.3 API 호출 함수 구현 (예상 시간: 4시간)

  - fetchFromAPI() 함수 구현 (frankfurter.app API 호출)
  - 5초 타임아웃 처리
  - 에러 처리 (네트워크 오류, 잘못된 응답)
  - 필요한 통화(KRW, USD, JPY)만 추출
  - 산출물: services/exchangeRateService.ts
  - _Requirements: 2.1, 2.7, 8.5_

- [ ] 3.4 환율 조회 메인 함수 구현 (예상 시간: 3시간)

  - getExchangeRates() 함수 구현 (캐시 우선 전략)
  - refreshExchangeRates() 함수 구현 (강제 새로고침)
  - 오프라인 모드 처리 (캐시 폴백)
  - 기본 환율(1:1) 폴백
  - 산출물: services/exchangeRateService.ts
  - _Requirements: 2.1, 2.2, 2.5, 2.6, 7.5_

- [ ]\* 3.5 Unit test: ExchangeRateService (예상 시간: 3시간)

  - API 호출 성공 시나리오 테스트
  - 캐시 저장 및 로드 테스트
  - 네트워크 오류 처리 테스트
  - 타임아웃 처리 테스트
  - 산출물: **tests**/exchangeRateService.test.ts

- [ ] 4. Checkpoint - 기본 로직 테스트

  - 모든 테스트가 통과하는지 확인
  - CurrencyConverter와 ExchangeRateService가 독립적으로 동작하는지 검증
  - 문제가 있으면 사용자에게 질문

- [ ] 5. CurrencyContext 구현
- [ ] 5.1 Context 기본 구조 생성 (예상 시간: 2시간)

  - CurrencyContext 생성
  - CurrencyProvider 컴포넌트 구현
  - useCurrency 훅 구현
  - 산출물: context/CurrencyProvider.tsx
  - _Requirements: 1.1, 1.2_

- [ ] 5.2 기준 통화 관리 로직 구현 (예상 시간: 3시간)

  - AsyncStorage에서 기준 통화 로드
  - 시스템 언어 기반 기본 통화 설정 (ko: KRW, en: USD, ja: JPY)
  - setBaseCurrency() 함수 구현 (AsyncStorage 저장)
  - 산출물: context/CurrencyProvider.tsx
  - _Requirements: 1.3, 1.4, 1.5, 6.5_

- [ ]\* 5.3 Property test: 기준 통화 저장 및 로드 일관성 (예상 시간: 2시간)

  - **Property 1: 기준 통화 저장 및 로드 일관성**
  - **Validates: Requirements 1.3, 1.4**
  - 임의의 통화를 저장하고 로드하여 일관성 검증
  - 산출물: **tests**/CurrencyProvider.property.test.ts

- [ ] 5.4 환율 정보 관리 로직 구현 (예상 시간: 4시간)

  - ExchangeRateService 연동
  - 앱 시작 시 환율 정보 로드 (비동기)
  - refreshRates() 함수 구현
  - 로딩 상태 및 에러 상태 관리
  - 산출물: context/CurrencyProvider.tsx
  - _Requirements: 2.1, 2.2, 7.5, 8.1, 8.2_

- [ ] 5.5 convertAmount 헬퍼 함수 구현 (예상 시간: 2시간)

  - CurrencyConverter를 래핑하는 헬퍼 함수
  - 현재 기준 통화와 환율 정보를 자동으로 사용
  - 산출물: context/CurrencyProvider.tsx
  - _Requirements: 3.1, 3.2_

- [ ] 5.6 App.tsx에 CurrencyProvider 추가 (예상 시간: 1시간)

  - ThemeProvider와 AuthProvider 사이에 CurrencyProvider 추가
  - 산출물: App.tsx (수정)
  - _Requirements: 1.1_

- [ ]\* 5.7 Unit test: CurrencyContext (예상 시간: 3시간)

  - 초기화 테스트 (기본 통화 설정)
  - 기준 통화 변경 테스트
  - 환율 정보 로드 테스트
  - AsyncStorage 연동 테스트
  - 산출물: **tests**/CurrencyProvider.test.ts

- [ ] 6. 다국어 지원 추가
- [ ] 6.1 번역 키 추가 (예상 시간: 2시간)

  - locales/ko.json에 currency 섹션 추가
  - locales/en.json에 currency 섹션 추가
  - locales/ja.json에 currency 섹션 추가
  - 산출물: locales/ko.json, locales/en.json, locales/ja.json (수정)
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [ ] 7. CurrencySelector 컴포넌트 구현
- [ ] 7.1 CurrencySelector UI 구현 (예상 시간: 4시간)

  - 현재 선택된 통화 표시 버튼
  - 통화 선택 모달 또는 액션 시트
  - 각 통화 옵션 렌더링 (통화코드 - 통화명)
  - 다국어 지원
  - 산출물: components/CurrencySelector.tsx
  - _Requirements: 1.2, 9.2_

- [ ] 7.2 Settings 화면에 CurrencySelector 추가 (예상 시간: 2시간)

  - '화폐 단위 설정' 섹션 추가
  - CurrencySelector 컴포넌트 통합
  - useCurrency 훅 사용하여 상태 연동
  - 산출물: screens/Settings.tsx (수정)
  - _Requirements: 1.1, 1.2, 1.3_

- [ ] 7.3 환율 정보 표시 추가 (예상 시간: 2시간)

  - 마지막 업데이트 시각 표시
  - 환율 정보 오래됨 경고 표시 (24시간 이상)
  - 수동 새로고침 버튼 추가
  - 산출물: screens/Settings.tsx (수정)
  - _Requirements: 7.3, 7.4, 7.5_

- [ ] 8. TotalExpenseHeader 컴포넌트 구현
- [ ] 8.1 TotalExpenseHeader 컴포넌트 생성 (예상 시간: 3시간)

  - 구독 목록을 props로 받음
  - useCurrency 훅으로 기준 통화 및 환율 정보 조회
  - 각 구독을 기준 통화로 변환
  - 월간/연간 구독 정규화 (연간 ÷ 12)
  - 총 지출액 계산 및 포맷팅
  - useMemo로 계산 최적화
  - 산출물: components/home/TotalExpenseHeader.tsx
  - _Requirements: 4.1, 4.5, 8.4_

- [ ]\* 8.2 Property test: 총 지출액 계산 일관성 (예상 시간: 2시간)

  - **Property 5: 총 지출액 계산 일관성**
  - **Validates: Requirements 4.1, 4.5**
  - 임의의 구독 목록에 대해 총 지출액 계산 검증
  - 월간/연간 정규화 검증
  - 산출물: **tests**/TotalExpenseHeader.property.test.ts

- [ ] 8.3 Home 화면에 TotalExpenseHeader 추가 (예상 시간: 1시간)

  - Header 컴포넌트 아래에 TotalExpenseHeader 추가
  - subscriptions를 props로 전달
  - 산출물: screens/Home.tsx (수정)
  - _Requirements: 4.1, 4.2_

- [ ] 9. SubscriptionCard 환산 가격 표시 추가
- [ ] 9.1 SubscriptionCard에 환산 가격 로직 추가 (예상 시간: 3시간)

  - useCurrency 훅으로 기준 통화 조회
  - 원본 통화와 기준 통화 비교
  - 다른 경우 convertAmount로 환산 가격 계산
  - 환산 가격 UI 추가 (작은 폰트, 낮은 투명도)
  - 다국어 지원 ("약" 접두사)
  - 산출물: components/home/SubscriptionCard.tsx (수정)
  - _Requirements: 5.1, 5.2, 5.3, 9.3_

- [ ] 10. Checkpoint - 전체 통합 테스트

  - 모든 테스트가 통과하는지 확인
  - 설정 화면에서 기준 통화 변경 시 홈 화면이 즉시 업데이트되는지 확인
  - 오프라인 모드에서 캐시된 환율이 사용되는지 확인
  - 문제가 있으면 사용자에게 질문

- [ ]\* 11. Integration test: 주요 사용자 플로우 (예상 시간: 4시간)

  - 앱 시작 → 환율 로드 → 홈 화면 표시 플로우
  - 설정 화면 → 기준 통화 변경 → 홈 화면 업데이트 플로우
  - 오프라인 모드 → 캐시 사용 플로우
  - 산출물: **tests**/integration/currencyFlow.test.ts

- [ ]\* 12. 문서화 및 코드 정리 (예상 시간: 2시간)
  - 각 함수에 JSDoc 주석 추가
  - README.md에 다중 통화 기능 설명 추가
  - 코드 포맷팅 및 린트 검사
  - 산출물: 업데이트된 코드 및 문서
