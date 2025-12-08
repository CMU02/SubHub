# Implementation Plan

- [ ] 1. 타입 정의 및 상수 설정
- [ ] 1.1 Currency 타입 정의 파일 생성

  - `types/Currency.ts` 파일 생성
  - CurrencyMode, BillingCycle, ExchangeRates 등 타입 정의
  - 통화 기호, 소수점 자릿수 등 상수 정의
  - _Requirements: 1.3, 1.4, 1.5, 6.1, 6.2_

- [ ] 2. 환율 서비스 구현
- [ ] 2.1 Exchange Rate Service 모듈 생성

  - `services/exchangeRateService.ts` 파일 생성
  - API 엔드포인트 설정 및 fetch 로직 구현
  - 응답 검증 함수 구현
  - Retry 로직 (exponential backoff) 구현
  - Fallback 환율 상수 정의
  - _Requirements: 1.1, 1.2, 7.1, 7.2, 7.3, 7.4_

- [ ]\* 2.2 Exchange Rate Service 단위 테스트 작성

  - API 응답 검증 테스트
  - Retry 로직 테스트
  - Fallback 동작 테스트
  - _Requirements: 1.1, 1.2, 7.3_

- [ ] 3. 통화 포맷팅 유틸리티 구현
- [ ] 3.1 Currency Formatter 유틸리티 생성

  - `utils/currencyFormatter.ts` 파일 생성
  - formatCurrency 함수 구현 (USD, KRW, JPY 포맷팅)
  - convertCurrency 함수 구현 (USD 기준 변환)
  - _Requirements: 1.3, 1.4, 1.5_

- [ ]\* 3.2 Currency Formatter 단위 테스트 작성

  - USD 포맷팅 테스트 (소수점 2자리)
  - KRW 포맷팅 테스트 (천 단위 구분자)
  - JPY 포맷팅 테스트 (천 단위 구분자)
  - 엣지 케이스 테스트 (0, 큰 숫자, 음수)
  - _Requirements: 1.3, 1.4, 1.5, 5.4_

- [ ]\* 3.3 Property 테스트 작성 - Currency formatting consistency

  - **Property 1: Currency formatting consistency**
  - **Validates: Requirements 1.3, 1.4, 1.5**
  - fast-check를 사용하여 랜덤 금액 생성
  - 모든 통화 모드에서 포맷 규칙 검증
  - 최소 100회 반복 실행
  - _Requirements: 1.3, 1.4, 1.5_

- [ ] 4. useExchangeRate Hook 구현
- [ ] 4.1 커스텀 Hook 생성

  - `hooks/useExchangeRate.ts` 파일 생성
  - 환율 데이터 fetch 로직 구현
  - AsyncStorage 캐싱 로직 구현 (1시간 TTL)
  - 로딩 및 에러 상태 관리
  - _Requirements: 1.1, 1.2, 4.1, 4.2, 4.3, 4.4, 4.5_

- [ ]\* 4.2 useExchangeRate Hook 단위 테스트 작성

  - Hook 반환값 구조 테스트
  - 캐시 동작 테스트 (1시간 이내 재사용)
  - 캐시 만료 후 재fetch 테스트
  - API 실패 시 fallback 테스트
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [ ] 5. ExpenseDashboard 컴포넌트 구현
- [ ] 5.1 메인 컴포넌트 생성

  - `components/home/ExpenseDashboard.tsx` 파일 생성
  - 기본 레이아웃 및 styled-components 정의
  - 구독 데이터로부터 총액 계산 로직 구현
  - 유효하지 않은 가격 필터링 로직 구현
  - _Requirements: 2.2, 3.1, 5.1, 5.3_

- [ ] 5.2 통화 선택 UI 구현

  - 통화 버튼 (USD/KRW/JPY) 컴포넌트 추가
  - 선택된 통화 상태 관리
  - 통화 변경 시 금액 변환 및 표시
  - _Requirements: 1.3, 1.4, 1.5_

- [ ] 5.3 청구 주기 토글 UI 구현

  - 월간/연간 토글 스위치 컴포넌트 추가
  - 토글 상태 관리
  - 연간 계산 로직 (월간 \* 12)
  - _Requirements: 2.1, 2.2, 2.3_

- [ ] 5.4 애니메이션 및 트랜지션 추가

  - 통화/주기 변경 시 fade 트랜지션 구현 (200-300ms)
  - 금액 표시 업데이트 애니메이션
  - _Requirements: 2.4, 3.4_

- [ ] 5.5 로딩 및 에러 상태 UI 구현

  - 로딩 스켈레톤 컴포넌트 추가
  - 환율 로딩 중 표시
  - 빈 구독 목록 처리 (0 표시)
  - _Requirements: 5.1, 5.2_

- [ ]\* 5.6 ExpenseDashboard 컴포넌트 단위 테스트 작성

  - 컴포넌트 렌더링 테스트
  - 통화 버튼 클릭 테스트
  - 청구 주기 토글 테스트
  - 금액 계산 로직 테스트
  - 빈 구독 목록 처리 테스트
  - _Requirements: 2.1, 2.2, 3.1, 5.1_

- [ ]\* 5.7 Property 테스트 작성 - Billing cycle calculation

  - **Property 2: Billing cycle calculation**
  - **Validates: Requirements 2.2, 2.3**
  - 랜덤 구독 목록 생성
  - 연간 = 월간 \* 12 검증
  - 최소 100회 반복 실행
  - _Requirements: 2.2, 2.3_

- [ ]\* 5.8 Property 테스트 작성 - Currency mode invariance

  - **Property 3: Currency mode invariance**
  - **Validates: Requirements 2.5**
  - 랜덤 초기 상태 생성
  - 청구 주기 변경 후 통화 모드 불변 검증
  - 최소 100회 반복 실행
  - _Requirements: 2.5_

- [ ]\* 5.9 Property 테스트 작성 - Subscription filtering

  - **Property 4: Subscription filtering**
  - **Validates: Requirements 5.3**
  - 유효/무효 가격이 섞인 구독 목록 생성
  - 유효한 가격만 합계에 포함되는지 검증
  - 최소 100회 반복 실행
  - _Requirements: 5.3_

- [ ] 6. 사용자 설정 지속성 구현
- [ ] 6.1 Preference 저장/로드 로직 추가

  - AsyncStorage에 통화 모드 저장/로드
  - AsyncStorage에 청구 주기 저장/로드
  - 컴포넌트 마운트 시 저장된 설정 복원
  - 기본값 처리 (USD, Monthly)
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ]\* 6.2 Preference 지속성 단위 테스트 작성

  - AsyncStorage mock 설정
  - 저장 로직 테스트
  - 로드 로직 테스트
  - 기본값 테스트
  - _Requirements: 6.1, 6.2, 6.5_

- [ ]\* 6.3 Property 테스트 작성 - Preference persistence

  - **Property 5: Preference persistence**
  - **Validates: Requirements 6.1, 6.2**
  - 랜덤 설정 생성
  - 저장 후 로드하여 동일성 검증
  - 최소 100회 반복 실행
  - _Requirements: 6.1, 6.2_

- [ ] 7. Home 화면 통합
- [ ] 7.1 Home 화면에 ExpenseDashboard 추가

  - `screens/Home.tsx` 수정
  - AdBanner와 SubscriptionList 사이에 ExpenseDashboard 배치
  - subscriptions prop 전달
  - 구독이 없을 때 대시보드 숨김 처리
  - _Requirements: 3.1_

- [ ]\* 7.2 Home 화면 통합 테스트 작성

  - 대시보드가 올바른 위치에 렌더링되는지 테스트
  - 구독 데이터가 올바르게 전달되는지 테스트
  - 빈 구독 목록일 때 대시보드가 숨겨지는지 테스트
  - _Requirements: 3.1_

- [ ] 8. 다국어 지원 추가
- [ ] 8.1 번역 문자열 추가

  - `locales/en.json`에 대시보드 관련 문자열 추가
  - `locales/ko.json`에 한국어 번역 추가
  - `locales/ja.json`에 일본어 번역 추가
  - ExpenseDashboard 컴포넌트에 useTranslation 적용
  - _Requirements: 2.1, 5.2_

- [ ] 9. 스타일링 및 테마 적용
- [ ] 9.1 테마 색상 적용

  - useColors hook을 사용하여 테마 색상 적용
  - 라이트/다크 모드 지원
  - 카드 스타일 디자인 구현 (그림자, 둥근 모서리)
  - 일관된 패딩 (16px) 적용
  - _Requirements: 3.2, 3.3, 3.5_

- [ ] 9.2 반응형 레이아웃 구현

  - 다양한 화면 크기에서 적절한 레이아웃
  - 텍스트 크기 조정 (최소 24pt)
  - 터치 타겟 크기 (최소 44x44pt)
  - _Requirements: 3.2_

- [ ] 10. 접근성 개선
- [ ] 10.1 접근성 레이블 추가

  - 모든 인터랙티브 요소에 accessibilityLabel 추가
  - 스크린 리더 지원
  - 색상 대비 확인 (최소 4.5:1)
  - _Requirements: 3.2_

- [ ] 11. 성능 최적화
- [ ] 11.1 메모이제이션 적용

  - useMemo로 총액 계산 최적화
  - useMemo로 통화 변환 최적화
  - useCallback으로 이벤트 핸들러 최적화
  - _Requirements: 2.4_

- [ ] 11.2 불필요한 리렌더링 방지

  - React.memo 적용 검토
  - 상태 업데이트 최적화
  - _Requirements: 2.4_

- [ ]\* 12. Property 테스트 작성 - API response validation
- [ ]\* 12.1 API 응답 검증 Property 테스트

  - **Property 6: API response validation**
  - **Validates: Requirements 7.3**
  - 다양한 응답 구조 생성
  - 검증 함수가 올바르게 유효/무효 판별하는지 검증
  - 최소 100회 반복 실행
  - _Requirements: 7.3_

- [ ] 13. 에러 처리 및 로깅
- [ ] 13.1 에러 로깅 구현

  - 환율 API 실패 시 에러 로깅
  - AsyncStorage 실패 시 에러 로깅
  - 타임스탬프 및 컨텍스트 정보 포함
  - _Requirements: 7.4_

- [ ] 13.2 사용자 친화적 에러 메시지

  - 환율 로딩 실패 시 메시지 표시
  - Fallback 환율 사용 중임을 알림 (선택적)
  - _Requirements: 1.2, 5.2_

- [ ] 14. 최종 체크포인트
  - 모든 테스트가 통과하는지 확인
  - 라이트/다크 모드에서 UI 확인
  - 다양한 구독 시나리오 테스트 (0개, 1개, 많은 구독)
  - 환율 API 실패 시나리오 테스트
  - 성능 확인 (렌더링 시간, 애니메이션 부드러움)
  - 접근성 확인
  - 사용자에게 질문이 있으면 문의
