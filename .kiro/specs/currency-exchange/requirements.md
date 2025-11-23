# Requirements Document

## Introduction

SubHub 앱에 다중 통화 지원 및 환율 변환 기능을 추가합니다. 사용자가 OCR로 인식한 구독 정보에는 다양한 통화(KRW, USD, JPY 등)가 포함될 수 있으며, 홈 화면에서 사용자가 설정한 기준 통화(Base Currency)로 자동 환산하여 총 지출액을 표시합니다. 이를 통해 여러 통화로 결제되는 구독 서비스를 하나의 통화 기준으로 통합 관리할 수 있습니다.

## Glossary

- **System**: SubHub 구독 관리 애플리케이션
- **Base Currency**: 사용자가 설정한 기준 통화 (KRW, USD, JPY 중 선택)
- **Original Currency**: 구독 서비스의 원본 결제 통화
- **Exchange Rate**: 통화 간 환율 정보
- **Exchange Rate API**: 실시간 환율 정보를 제공하는 외부 API (frankfurter.app)
- **Cache**: 환율 정보를 로컬에 저장하여 API 호출을 줄이는 메커니즘
- **Currency Converter**: 통화 변환 로직을 담당하는 유틸리티 클래스
- **Exchange Rate Service**: 환율 API 호출 및 캐싱을 담당하는 서비스 클래스

## Requirements

### Requirement 1: 사용자 기준 통화 설정

**User Story:** As a user, I want to set my preferred base currency, so that I can view all subscription costs in a single currency that I'm familiar with.

#### Acceptance Criteria

1. WHEN 사용자가 설정(Settings) 화면에 접근 THEN System SHALL '화폐 단위 설정' 메뉴 항목을 표시
2. WHEN 사용자가 '화폐 단위 설정' 메뉴를 선택 THEN System SHALL KRW, USD, JPY 중 선택할 수 있는 선택 UI를 표시
3. WHEN 사용자가 기준 통화를 선택하고 저장 THEN System SHALL 선택된 통화를 AsyncStorage에 저장하고 즉시 적용
4. WHEN 사용자가 앱을 재시작 THEN System SHALL 이전에 저장된 기준 통화 설정을 로드하여 적용
5. IF 사용자가 기준 통화를 설정하지 않은 경우 THEN System SHALL 시스템 언어 설정에 따라 기본값을 자동 설정 (한국어: KRW, 영어: USD, 일본어: JPY)

### Requirement 2: 환율 정보 조회 및 캐싱

**User Story:** As a user, I want the app to automatically fetch and cache exchange rates, so that I can see converted prices even when offline.

#### Acceptance Criteria

1. WHEN 앱이 시작되고 네트워크 연결이 가능한 경우 THEN System SHALL frankfurter.app API를 호출하여 최신 환율 정보를 조회
2. WHEN 환율 정보 조회가 성공 THEN System SHALL 환율 데이터를 AsyncStorage에 현재 타임스탬프와 함께 저장
3. WHEN 캐시된 환율 정보가 24시간 이내인 경우 THEN System SHALL 캐시된 환율 정보를 사용하고 API 호출을 생략
4. WHEN 캐시된 환율 정보가 24시간을 초과한 경우 THEN System SHALL 새로운 환율 정보를 API에서 조회하고 캐시를 갱신
5. IF 네트워크 연결이 불가능하거나 API 호출이 실패한 경우 THEN System SHALL 캐시된 환율 정보를 사용하고 사용자에게 "오프라인 환율 사용 중" 메시지를 표시
6. IF 캐시된 환율 정보도 없고 API 호출도 실패한 경우 THEN System SHALL 기본 환율(1:1)을 사용하고 사용자에게 경고 메시지를 표시
7. WHEN API 응답 시간이 5초를 초과 THEN System SHALL 요청을 타임아웃 처리하고 캐시된 환율을 사용

### Requirement 3: 통화 변환 로직

**User Story:** As a user, I want subscription prices to be automatically converted to my base currency, so that I can easily understand the total cost.

#### Acceptance Criteria

1. WHEN CurrencyConverter가 amount, fromCurrency, toCurrency를 입력받음 THEN System SHALL 환율을 적용하여 변환된 금액을 반환
2. WHEN fromCurrency와 toCurrency가 동일한 경우 THEN System SHALL 환율 계산 없이 원본 금액을 그대로 반환
3. WHEN 환율 정보가 존재하지 않는 통화 쌍인 경우 THEN System SHALL 원본 금액을 반환하고 콘솔에 경고 로그를 출력
4. WHEN 변환 금액이 계산됨 THEN System SHALL 소수점 둘째 자리까지 반올림하여 반환
5. WHEN 입력된 amount가 0 또는 음수인 경우 THEN System SHALL 0을 반환

### Requirement 4: 홈 화면 총 지출액 표시

**User Story:** As a user, I want to see the total monthly cost of all subscriptions in my base currency, so that I can track my overall spending.

#### Acceptance Criteria

1. WHEN 홈 화면이 로드되고 구독 목록이 존재 THEN System SHALL 모든 구독의 가격을 사용자의 기준 통화로 변환하여 합산
2. WHEN 총 지출액이 계산됨 THEN System SHALL 헤더 영역에 "이번 달 총 지출: {금액} {통화기호}" 형식으로 표시
3. WHEN 사용자가 기준 통화를 변경 THEN System SHALL 총 지출액을 새로운 기준 통화로 즉시 재계산하여 표시
4. WHEN 구독 목록이 비어있는 경우 THEN System SHALL 총 지출액을 "0 {통화기호}"로 표시
5. WHEN 월간 구독(monthly)과 연간 구독(yearly)이 혼재된 경우 THEN System SHALL 연간 구독 가격을 12로 나누어 월 단위로 환산한 후 합산

### Requirement 5: 구독 카드 환산 가격 표시

**User Story:** As a user, I want to see both the original price and converted price for each subscription, so that I can understand the cost in different currencies.

#### Acceptance Criteria

1. WHEN 구독 카드가 렌더링됨 THEN System SHALL 원본 가격을 "{금액} {원본통화기호}" 형식으로 표시
2. WHEN 원본 통화와 기준 통화가 다른 경우 THEN System SHALL 원본 가격 아래 또는 옆에 "(약 {변환금액} {기준통화기호})" 형식으로 환산 가격을 작게 표시
3. WHEN 원본 통화와 기준 통화가 동일한 경우 THEN System SHALL 환산 가격을 표시하지 않음
4. WHEN 환산 가격이 표시됨 THEN System SHALL 원본 가격보다 작은 폰트 크기와 낮은 투명도(opacity: 0.6)로 표시
5. WHEN 환율 정보가 없어 변환이 불가능한 경우 THEN System SHALL 환산 가격을 표시하지 않음

### Requirement 6: 데이터 모델 확장

**User Story:** As a developer, I want to extend the data model to support currency settings, so that the system can store and retrieve user preferences.

#### Acceptance Criteria

1. WHEN 사용자 설정 데이터 구조가 정의됨 THEN System SHALL baseCurrency 필드를 포함 (타입: 'KRW' | 'USD' | 'JPY')
2. WHEN Subscription 타입이 사용됨 THEN System SHALL 기존의 currency 필드를 originalCurrency로 인식하여 사용
3. WHEN 환율 캐시 데이터가 저장됨 THEN System SHALL rates 객체(통화 쌍별 환율)와 timestamp(저장 시각)를 포함
4. WHEN 환율 데이터가 AsyncStorage에 저장됨 THEN System SHALL '@subhub_exchange_rates' 키를 사용
5. WHEN 기준 통화 설정이 AsyncStorage에 저장됨 THEN System SHALL '@subhub_base_currency' 키를 사용

### Requirement 7: 오류 처리 및 사용자 피드백

**User Story:** As a user, I want to be informed when exchange rate data is unavailable, so that I understand the limitations of the displayed information.

#### Acceptance Criteria

1. WHEN 환율 API 호출이 실패하고 캐시가 있는 경우 THEN System SHALL 콘솔에 경고 로그를 출력하고 캐시된 데이터를 사용
2. WHEN 환율 API 호출이 실패하고 캐시도 없는 경우 THEN System SHALL 사용자에게 "환율 정보를 가져올 수 없습니다. 원본 가격으로 표시됩니다" 토스트 메시지를 표시
3. WHEN 오프라인 상태에서 캐시된 환율을 사용하는 경우 THEN System SHALL 설정 화면에 "마지막 업데이트: {날짜}" 정보를 표시
4. WHEN 환율 정보가 24시간 이상 오래된 경우 THEN System SHALL 설정 화면에 "환율 정보가 오래되었습니다. 네트워크 연결 후 새로고침하세요" 경고를 표시
5. IF 사용자가 수동으로 환율 새로고침을 요청 THEN System SHALL 캐시를 무시하고 API에서 최신 환율을 조회

### Requirement 8: 성능 및 최적화

**User Story:** As a user, I want the app to load quickly without unnecessary network calls, so that I can access my subscription information immediately.

#### Acceptance Criteria

1. WHEN 앱이 시작됨 THEN System SHALL 환율 조회를 백그라운드에서 비동기로 수행하여 UI 렌더링을 차단하지 않음
2. WHEN 환율 정보가 로드되는 동안 THEN System SHALL 캐시된 환율 또는 원본 가격을 먼저 표시
3. WHEN 환율 정보가 업데이트됨 THEN System SHALL UI를 자동으로 재렌더링하여 최신 환산 가격을 표시
4. WHEN 구독 목록이 100개 이상인 경우 THEN System SHALL 총 지출액 계산을 메모이제이션하여 불필요한 재계산을 방지
5. WHEN 환율 API 응답 크기가 50KB를 초과 THEN System SHALL 필요한 통화 쌍(KRW, USD, JPY)만 추출하여 저장

### Requirement 9: 다국어 지원

**User Story:** As a user, I want currency-related UI text to be displayed in my preferred language, so that I can understand the interface easily.

#### Acceptance Criteria

1. WHEN 설정 화면이 표시됨 THEN System SHALL '화폐 단위 설정' 메뉴 텍스트를 현재 언어로 표시 (한국어: "화폐 단위", 영어: "Currency", 일본어: "通貨")
2. WHEN 통화 선택 UI가 표시됨 THEN System SHALL 각 통화 옵션을 "통화코드 - 통화명" 형식으로 표시 (예: "KRW - 대한민국 원", "USD - US Dollar", "JPY - 日本円")
3. WHEN 환산 가격이 표시됨 THEN System SHALL "약" 접두사를 현재 언어로 표시 (한국어: "약", 영어: "approx.", 일본어: "約")
4. WHEN 총 지출액이 표시됨 THEN System SHALL "이번 달 총 지출" 텍스트를 현재 언어로 표시
5. WHEN 오류 메시지가 표시됨 THEN System SHALL 환율 관련 오류 메시지를 현재 언어로 표시

### Requirement 10: 통화 기호 표시

**User Story:** As a user, I want to see appropriate currency symbols for each currency, so that I can quickly identify the currency type.

#### Acceptance Criteria

1. WHEN KRW 금액이 표시됨 THEN System SHALL "₩" 기호를 사용하고 소수점 없이 정수로 표시
2. WHEN USD 금액이 표시됨 THEN System SHALL "$" 기호를 사용하고 소수점 둘째 자리까지 표시
3. WHEN JPY 금액이 표시됨 THEN System SHALL "¥" 기호를 사용하고 소수점 없이 정수로 표시
4. WHEN 통화 기호가 금액과 함께 표시됨 THEN System SHALL 통화 기호를 금액 앞에 배치 (예: "$14.99", "₩20,000")
5. WHEN 금액이 1,000 이상인 경우 THEN System SHALL 천 단위 구분 기호(,)를 사용하여 가독성을 향상 (예: "₩1,234,567")
