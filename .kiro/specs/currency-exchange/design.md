# Design Document

## Overview

SubHub 앱에 다중 통화 지원 및 환율 변환 기능을 추가하여, 사용자가 여러 통화로 결제되는 구독 서비스를 하나의 기준 통화로 통합 관리할 수 있도록 합니다. 이 기능은 다음 핵심 컴포넌트로 구성됩니다:

1. **ExchangeRateService**: 외부 API(frankfurter.app)를 통해 환율 정보를 조회하고 캐싱
2. **CurrencyConverter**: 통화 변환 로직을 제공하는 유틸리티
3. **CurrencyContext**: 기준 통화 설정 및 환율 정보를 전역 상태로 관리
4. **UI Components**: 설정 화면, 홈 화면, 구독 카드에 통화 관련 UI 추가

## Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        React Native App                      │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │   Settings   │    │     Home     │    │ Subscription │  │
│  │    Screen    │    │    Screen    │    │     Card     │  │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘  │
│         │                   │                    │           │
│         └───────────────────┼────────────────────┘           │
│                             │                                │
│                    ┌────────▼────────┐                       │
│                    │ CurrencyContext │                       │
│                    │   (Provider)    │                       │
│                    └────────┬────────┘                       │
│                             │                                │
│         ┌───────────────────┼───────────────────┐           │
│         │                   │                   │           │
│  ┌──────▼──────┐   ┌────────▼────────┐  ┌──────▼──────┐   │
│  │  Currency   │   │  ExchangeRate   │  │   Format    │   │
│  │  Converter  │   │    Service      │  │   Helpers   │   │
│  └─────────────┘   └────────┬────────┘  └─────────────┘   │
│                              │                              │
│                    ┌─────────▼─────────┐                    │
│                    │   AsyncStorage    │                    │
│                    │  (Cache Layer)    │                    │
│                    └─────────┬─────────┘                    │
└──────────────────────────────┼──────────────────────────────┘
                               │
                    ┌──────────▼──────────┐
                    │  Frankfurter API    │
                    │ (Exchange Rates)    │
                    └─────────────────────┘
```

### Component Interaction Flow

1. **앱 시작 시**:

   - CurrencyContext가 초기화되며 AsyncStorage에서 기준 통화 설정과 캐시된 환율 로드
   - ExchangeRateService가 백그라운드에서 환율 정보 갱신 (캐시가 만료된 경우)

2. **설정 화면에서 기준 통화 변경**:

   - 사용자가 통화 선택 → CurrencyContext 업데이트 → AsyncStorage 저장
   - 모든 구독 중인 컴포넌트가 자동으로 재렌더링

3. **홈 화면 총 지출액 계산**:

   - useSubscriptions 훅에서 구독 목록 조회
   - useCurrency 훅에서 기준 통화와 환율 정보 조회
   - CurrencyConverter로 각 구독 가격 변환 후 합산

4. **구독 카드 렌더링**:
   - 원본 통화와 기준 통화 비교
   - 다른 경우 CurrencyConverter로 환산 가격 계산 및 표시

## Components and Interfaces

### 1. ExchangeRateService

환율 정보를 조회하고 캐싱하는 서비스 클래스입니다.

```typescript
// services/exchangeRateService.ts

interface ExchangeRates {
  rates: Record<string, number>; // 통화 쌍별 환율 (예: { USD: 1, KRW: 1300, JPY: 150 })
  base: string; // 기준 통화 (API 응답의 base)
  timestamp: number; // 조회 시각 (밀리초)
}

interface ExchangeRateResponse {
  success: boolean;
  data?: ExchangeRates;
  error?: string;
  isFromCache?: boolean;
}

class ExchangeRateService {
  private static readonly API_URL = "https://api.frankfurter.app/latest";
  private static readonly CACHE_KEY = "@subhub_exchange_rates";
  private static readonly CACHE_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24시간
  private static readonly TIMEOUT_MS = 5000; // 5초

  /**
   * 환율 정보 조회 (캐시 우선)
   */
  static async getExchangeRates(): Promise<ExchangeRateResponse>;

  /**
   * 환율 정보 강제 새로고침
   */
  static async refreshExchangeRates(): Promise<ExchangeRateResponse>;

  /**
   * 캐시된 환율 정보 조회
   */
  private static async getCachedRates(): Promise<ExchangeRates | null>;

  /**
   * 환율 정보 캐시 저장
   */
  private static async saveCachedRates(rates: ExchangeRates): Promise<void>;

  /**
   * API에서 환율 정보 조회
   */
  private static async fetchFromAPI(): Promise<ExchangeRates>;

  /**
   * 캐시 만료 여부 확인
   */
  private static isCacheExpired(timestamp: number): boolean;
}
```

### 2. CurrencyConverter

통화 변환 로직을 제공하는 유틸리티 클래스입니다.

```typescript
// utils/currencyConverter.ts

type Currency = "KRW" | "USD" | "JPY";

class CurrencyConverter {
  /**
   * 금액을 다른 통화로 변환
   * @param amount 변환할 금액
   * @param fromCurrency 원본 통화
   * @param toCurrency 대상 통화
   * @param rates 환율 정보
   * @returns 변환된 금액 (소수점 둘째 자리 반올림)
   */
  static convert(
    amount: number,
    fromCurrency: Currency,
    toCurrency: Currency,
    rates: Record<string, number>
  ): number;

  /**
   * 통화 기호 반환
   */
  static getCurrencySymbol(currency: Currency): string;

  /**
   * 금액 포맷팅 (통화 기호 + 천 단위 구분)
   */
  static formatAmount(amount: number, currency: Currency): string;

  /**
   * 소수점 자리수 결정 (KRW, JPY는 0, USD는 2)
   */
  static getDecimalPlaces(currency: Currency): number;
}
```

### 3. CurrencyContext

기준 통화 설정과 환율 정보를 전역 상태로 관리하는 Context입니다.

```typescript
// context/CurrencyProvider.tsx

type Currency = "KRW" | "USD" | "JPY";

interface CurrencyContextValue {
  baseCurrency: Currency;
  setBaseCurrency: (currency: Currency) => Promise<void>;
  exchangeRates: Record<string, number> | null;
  isLoadingRates: boolean;
  ratesError: string | null;
  lastUpdated: number | null;
  refreshRates: () => Promise<void>;
  convertAmount: (amount: number, fromCurrency: Currency) => number;
}

interface CurrencyProviderProps {
  children: ReactNode;
}

export function CurrencyProvider({
  children,
}: CurrencyProviderProps): JSX.Element;
export function useCurrency(): CurrencyContextValue;
```

**주요 기능**:

- 앱 시작 시 AsyncStorage에서 기준 통화 설정 로드
- 시스템 언어에 따른 기본 통화 설정 (ko: KRW, en: USD, ja: JPY)
- ExchangeRateService를 통한 환율 정보 로드 및 자동 갱신
- 기준 통화 변경 시 AsyncStorage 저장 및 상태 업데이트

### 4. UI Components

#### CurrencySelector (설정 화면)

```typescript
// components/CurrencySelector.tsx

interface CurrencySelectorProps {
  value: Currency;
  onChange: (currency: Currency) => void;
}

export default function CurrencySelector({
  value,
  onChange,
}: CurrencySelectorProps): JSX.Element;
```

**UI 구조**:

- 현재 선택된 통화를 표시하는 버튼
- 클릭 시 통화 선택 모달 또는 액션 시트 표시
- 각 통화 옵션: "통화코드 - 통화명" 형식 (다국어 지원)

#### TotalExpenseHeader (홈 화면)

```typescript
// components/home/TotalExpenseHeader.tsx

interface TotalExpenseHeaderProps {
  subscriptions: Subscription[];
}

export default function TotalExpenseHeader({
  subscriptions,
}: TotalExpenseHeaderProps): JSX.Element;
```

**기능**:

- 모든 구독의 가격을 기준 통화로 변환하여 합산
- 월간/연간 구독 구분하여 월 단위로 환산
- "이번 달 총 지출: {금액} {통화기호}" 형식으로 표시
- useMemo를 사용하여 불필요한 재계산 방지

#### SubscriptionCard (수정)

기존 SubscriptionCard 컴포넌트에 환산 가격 표시 기능 추가:

```typescript
// components/home/SubscriptionCard.tsx (수정)

interface SubscriptionCardProps {
  subscription: Subscription;
  onPress: () => void;
  onDelete: () => void;
}

// 추가 렌더링 로직:
// - 원본 가격 표시
// - 원본 통화 ≠ 기준 통화인 경우 환산 가격 표시
// - 환산 가격은 작은 폰트, 낮은 투명도로 표시
```

## Data Models

### UserSettings (새로 추가)

```typescript
// types/UserSettings.ts

export interface UserSettings {
  baseCurrency: "KRW" | "USD" | "JPY";
}
```

**저장 위치**: AsyncStorage (`@subhub_base_currency`)

### ExchangeRates (새로 추가)

```typescript
// types/ExchangeRate.ts

export interface ExchangeRates {
  rates: Record<string, number>;
  base: string;
  timestamp: number;
}
```

**저장 위치**: AsyncStorage (`@subhub_exchange_rates`)

### Subscription (기존 타입 활용)

기존 Subscription 타입의 `currency` 필드를 `originalCurrency`로 인식하여 사용합니다.
타입 정의 변경은 불필요하며, 코드에서 `subscription.currency`를 원본 통화로 취급합니다.

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: 기준 통화 저장 및 로드 일관성

_For any_ 유효한 통화 값 (KRW, USD, JPY), 해당 통화를 기준 통화로 저장한 후 AsyncStorage에서 로드하면 동일한 값이 반환되어야 합니다.

**Validates: Requirements 1.3, 1.4**

### Property 2: 캐시 만료 판단 일관성

_For any_ 타임스탬프, 현재 시각과의 차이가 24시간(86,400,000ms) 미만이면 캐시가 유효하고, 24시간 이상이면 캐시가 만료되어야 합니다.

**Validates: Requirements 2.3, 2.4**

### Property 3: 통화 변환 기본 속성

_For any_ 유효한 금액, 원본 통화, 대상 통화, 환율 정보가 주어졌을 때, CurrencyConverter.convert()는 다음을 만족해야 합니다:

- 결과는 항상 0 이상의 숫자
- 소수점 둘째 자리까지만 존재
- 원본 통화와 대상 통화가 같으면 원본 금액과 동일

**Validates: Requirements 3.1, 3.2, 3.4**

### Property 4: 통화 변환 항등 속성 (Identity)

_For any_ 유효한 금액과 통화, 동일한 통화로 변환하면 원본 금액이 그대로 반환되어야 합니다.
즉, `convert(amount, currency, currency, rates) === amount`

**Validates: Requirements 3.2**

### Property 5: 총 지출액 계산 일관성

_For any_ 구독 목록, 각 구독을 기준 통화로 변환한 금액의 합은 총 지출액과 동일해야 합니다.
월간/연간 구독은 월 단위로 정규화되어야 합니다.

**Validates: Requirements 4.1, 4.5**

### Property 6: 통화 포맷팅 - KRW

_For any_ KRW 금액, formatAmount() 함수는 다음을 만족해야 합니다:

- "₩" 기호로 시작
- 소수점이 없음 (정수)
- 1,000 이상이면 천 단위 구분 기호(,) 포함

**Validates: Requirements 10.1, 10.4, 10.5**

### Property 7: 통화 포맷팅 - USD

_For any_ USD 금액, formatAmount() 함수는 다음을 만족해야 합니다:

- "$" 기호로 시작
- 소수점 둘째 자리까지 표시
- 1,000 이상이면 천 단위 구분 기호(,) 포함

**Validates: Requirements 10.2, 10.4, 10.5**

### Property 8: 통화 포맷팅 - JPY

_For any_ JPY 금액, formatAmount() 함수는 다음을 만족해야 합니다:

- "¥" 기호로 시작
- 소수점이 없음 (정수)
- 1,000 이상이면 천 단위 구분 기호(,) 포함

**Validates: Requirements 10.3, 10.4, 10.5**

### Property 9: 통화 기호 위치 일관성

_For any_ 통화와 금액, formatAmount() 함수의 결과는 항상 통화 기호로 시작해야 합니다.

**Validates: Requirements 10.4**

## Error Handling

### 1. 네트워크 오류 처리

**시나리오**: 환율 API 호출 실패

- **대응**: 캐시된 환율 정보 사용
- **사용자 피드백**: 콘솔 경고 로그 출력
- **폴백**: 캐시도 없으면 기본 환율(1:1) 사용 및 토스트 메시지 표시

**시나리오**: API 응답 타임아웃 (5초 초과)

- **대응**: 요청 취소 및 캐시된 환율 사용
- **사용자 피드백**: 콘솔 경고 로그 출력

### 2. 데이터 무결성 오류

**시나리오**: 잘못된 환율 데이터 (음수, NaN 등)

- **대응**: 해당 통화 쌍 무시 및 원본 금액 반환
- **로깅**: 콘솔에 경고 로그 출력

**시나리오**: AsyncStorage 읽기/쓰기 실패

- **대응**: 메모리 내 상태만 사용 (앱 재시작 시 초기화)
- **로깅**: 콘솔에 에러 로그 출력

### 3. 사용자 입력 오류

**시나리오**: 잘못된 통화 코드

- **대응**: 기본 통화(시스템 언어 기반) 사용
- **로깅**: 콘솔에 경고 로그 출력

**시나리오**: 음수 또는 0 금액

- **대응**: 0 반환
- **로깅**: 필요 없음 (정상 처리)

### 4. 오프라인 모드

**시나리오**: 네트워크 연결 없음

- **대응**: 캐시된 환율 정보 사용
- **사용자 피드백**: 설정 화면에 "마지막 업데이트: {날짜}" 표시
- **제한사항**: 환율 정보가 오래될 수 있음을 사용자에게 알림

## Testing Strategy

### Unit Tests

다음 컴포넌트에 대한 단위 테스트를 작성합니다:

1. **CurrencyConverter**:

   - 기본 변환 로직 (USD → KRW, KRW → JPY 등)
   - 동일 통화 변환 (항등 속성)
   - 에지 케이스 (0, 음수, 매우 큰 수)
   - 포맷팅 함수 (각 통화별)

2. **ExchangeRateService**:

   - API 호출 성공 시나리오
   - 캐시 저장 및 로드
   - 캐시 만료 판단
   - 네트워크 오류 처리

3. **CurrencyContext**:
   - 초기화 (기본 통화 설정)
   - 기준 통화 변경
   - 환율 정보 로드
   - AsyncStorage 연동

### Property-Based Tests

Property-based testing 라이브러리로 **fast-check**를 사용합니다.
각 테스트는 최소 100회 반복 실행하여 다양한 입력에 대한 속성을 검증합니다.

1. **Property 1-9**: 위에서 정의한 각 correctness property를 property-based test로 구현
2. 각 테스트는 주석으로 해당 property 번호와 텍스트를 명시
3. 임의의 입력 생성을 위한 커스텀 generator 작성:
   - `currencyArbitrary`: 'KRW' | 'USD' | 'JPY' 생성
   - `amountArbitrary`: 0 이상의 실수 생성
   - `exchangeRatesArbitrary`: 유효한 환율 객체 생성
   - `subscriptionListArbitrary`: 구독 목록 생성

### Integration Tests

1. **CurrencyContext + ExchangeRateService**:

   - 앱 시작 시 환율 로드 플로우
   - 기준 통화 변경 시 UI 업데이트

2. **Home Screen + CurrencyContext**:

   - 총 지출액 계산 및 표시
   - 기준 통화 변경 시 재계산

3. **Settings Screen + CurrencyContext**:
   - 기준 통화 선택 및 저장
   - 환율 정보 표시

### Test Coverage Goals

- 단위 테스트: 80% 이상 코드 커버리지
- Property-based 테스트: 모든 correctness properties 커버
- Integration 테스트: 주요 사용자 플로우 커버

## Implementation Details

### 1. Frankfurter API 사용법

**API Endpoint**: `https://api.frankfurter.app/latest`

**요청 예시**:

```
GET https://api.frankfurter.app/latest?from=USD&to=KRW,JPY
```

**응답 예시**:

```json
{
  "amount": 1.0,
  "base": "USD",
  "date": "2024-01-15",
  "rates": {
    "KRW": 1300.5,
    "JPY": 149.8
  }
}
```

**특징**:

- 무료, 인증 불필요
- 일일 업데이트 (유럽 중앙은행 기준)
- Rate limit: 없음 (합리적 사용 권장)

### 2. AsyncStorage 키 구조

```typescript
// 기준 통화 설정
'@subhub_base_currency': 'KRW' | 'USD' | 'JPY'

// 환율 캐시
'@subhub_exchange_rates': {
  rates: {
    USD: 1,
    KRW: 1300.5,
    JPY: 149.8
  },
  base: 'USD',
  timestamp: 1705334400000
}
```

### 3. 환율 변환 알고리즘

```typescript
// USD를 base로 하는 환율 데이터 가정
// rates = { USD: 1, KRW: 1300, JPY: 150 }

// KRW → JPY 변환 예시:
// 1. KRW를 USD로 변환: amount / rates.KRW
// 2. USD를 JPY로 변환: (amount / rates.KRW) * rates.JPY
// 결과: amount * (rates.JPY / rates.KRW)

function convert(amount, from, to, rates) {
  if (from === to) return amount;
  if (amount <= 0) return 0;

  const fromRate = rates[from] || 1;
  const toRate = rates[to] || 1;

  const result = amount * (toRate / fromRate);
  return Math.round(result * 100) / 100; // 소수점 둘째 자리 반올림
}
```

### 4. 성능 최적화

**메모이제이션**:

```typescript
// useMemo를 사용하여 총 지출액 계산 최적화
const totalExpense = useMemo(() => {
  return subscriptions.reduce((sum, sub) => {
    const monthlyAmount =
      sub.billingCycle === "yearly" ? sub.price / 12 : sub.price;
    const converted = convertAmount(monthlyAmount, sub.currency);
    return sum + converted;
  }, 0);
}, [subscriptions, baseCurrency, exchangeRates]);
```

**비동기 로딩**:

```typescript
// CurrencyProvider 초기화 시
useEffect(() => {
  // UI 렌더링을 차단하지 않음
  loadExchangeRates().catch(console.error);
}, []);
```

### 5. 다국어 지원

**번역 키 추가** (locales/ko.json, en.json, ja.json):

```json
{
  "currency": {
    "title": "화폐 단위",
    "krw": "대한민국 원",
    "usd": "US Dollar",
    "jpy": "日本円",
    "approx": "약",
    "totalExpense": "이번 달 총 지출",
    "lastUpdated": "마지막 업데이트",
    "updateFailed": "환율 정보를 가져올 수 없습니다",
    "usingOfflineRates": "오프라인 환율 사용 중",
    "ratesOutdated": "환율 정보가 오래되었습니다"
  }
}
```

## Security Considerations

1. **API 키 불필요**: Frankfurter API는 인증이 필요 없어 보안 위험 최소화
2. **데이터 검증**: API 응답 데이터의 타입과 범위를 검증하여 잘못된 데이터 방지
3. **Rate Limiting**: 캐싱을 통해 API 호출 빈도를 제한하여 서비스 남용 방지
4. **로컬 저장소**: AsyncStorage에 민감한 정보 없음 (환율 정보만 저장)

## Performance Considerations

1. **캐싱 전략**: 24시간 캐시로 API 호출 최소화
2. **메모이제이션**: 총 지출액 계산 결과 캐싱
3. **비동기 로딩**: 환율 정보 로드가 UI 렌더링을 차단하지 않음
4. **데이터 크기 최적화**: 필요한 통화(KRW, USD, JPY)만 저장

## Accessibility Considerations

1. **통화 기호**: 스크린 리더가 읽을 수 있도록 aria-label 제공
2. **색상 대비**: 환산 가격 텍스트의 투명도를 0.6으로 설정하되, 최소 대비율(4.5:1) 유지
3. **터치 영역**: 통화 선택 버튼의 최소 크기 44x44pt 보장

## Migration Strategy

기존 사용자를 위한 마이그레이션 전략:

1. **기본 통화 설정**:

   - 기존 사용자는 시스템 언어에 따라 자동 설정
   - 설정 화면에서 변경 가능함을 알림

2. **기존 구독 데이터**:

   - 기존 `currency` 필드를 그대로 사용 (변경 불필요)
   - 새로운 필드 추가 없음

3. **점진적 롤아웃**:
   - Phase 1: 환율 서비스 및 변환 로직 배포
   - Phase 2: UI 업데이트 (설정 화면, 홈 화면)
   - Phase 3: 사용자 피드백 수집 및 개선

## Future Enhancements

1. **더 많은 통화 지원**: EUR, GBP, CNY 등 추가
2. **사용자 정의 환율**: 수동으로 환율 입력 가능
3. **환율 알림**: 환율 변동 시 알림 기능
4. **환율 차트**: 환율 변동 추이 시각화
5. **오프라인 우선 모드**: 네트워크 없이도 완전한 기능 제공
