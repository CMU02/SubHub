# Design Document

## Overview

이 설계 문서는 SubHub 앱에 환율 변환 기능과 총 지출 대시보드를 추가하는 기능의 상세 설계를 정의합니다. 사용자는 실시간 환율을 기반으로 구독 서비스의 총 비용을 USD, KRW, JPY 통화로 확인할 수 있으며, 월간/연간 단위로 전환하여 볼 수 있습니다.

### Key Features

1. **환율 변환 Hook**: 실시간 환율 데이터를 가져오고 캐싱하는 재사용 가능한 커스텀 Hook
2. **총 지출 대시보드 컴포넌트**: 구독 비용 합계를 표시하는 시각적 UI 컴포넌트
3. **통화 모드 전환**: USD, KRW, JPY 간 전환 기능
4. **청구 주기 토글**: 월간/연간 표시 전환 기능
5. **사용자 설정 지속성**: AsyncStorage를 통한 선호도 저장

## Architecture

### Component Hierarchy

```
Home Screen
├── Header
├── AdBanner
├── ExpenseDashboard (NEW)
│   ├── CurrencySelector
│   ├── BillingCycleToggle
│   └── TotalAmountDisplay
└── SubscriptionList
    └── SubscriptionCard[]
```

### Data Flow

```
Subscriptions (from useSubscriptions)
    ↓
ExpenseDashboard
    ↓
useExchangeRate Hook → Exchange Rate API
    ↓                      ↓ (on failure)
Current Rates          Fallback Rates
    ↓
Currency Conversion Logic
    ↓
Formatted Display Amount
```

### Module Structure

```
/hooks
  └── useExchangeRate.ts          # 환율 데이터 관리 Hook

/components/home
  └── ExpenseDashboard.tsx         # 메인 대시보드 컴포넌트

/services
  └── exchangeRateService.ts       # 환율 API 통신 서비스

/utils
  └── currencyFormatter.ts         # 통화 포맷팅 유틸리티

/types
  └── Currency.ts                  # 통화 관련 타입 정의
```

## Components and Interfaces

### 1. ExpenseDashboard Component

메인 대시보드 컴포넌트로, Home 화면의 AdBanner와 SubscriptionList 사이에 위치합니다.

#### Props Interface

```typescript
interface ExpenseDashboardProps {
  subscriptions: Subscription[];
}
```

#### Internal State

```typescript
const [currencyMode, setCurrencyMode] = useState<CurrencyMode>("USD");
const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
```

#### Styled Components

- `DashboardContainer`: 카드 스타일의 컨테이너 (16px padding, rounded corners, shadow)
- `HeaderRow`: 통화 선택기와 청구 주기 토글을 포함하는 상단 행
- `AmountDisplay`: 총액을 표시하는 큰 텍스트 (24pt+, bold)
- `CurrencyButton`: 통화 선택 버튼 (USD/KRW/JPY)
- `CycleToggle`: 월간/연간 토글 스위치

### 2. useExchangeRate Hook

환율 데이터를 관리하는 커스텀 Hook입니다.

#### Return Interface

```typescript
interface UseExchangeRateReturn {
  rates: ExchangeRates | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

interface ExchangeRates {
  USD_KRW: number;
  USD_JPY: number;
  lastUpdated: number; // timestamp
}
```

#### Implementation Strategy

1. **Caching**: AsyncStorage에 환율 데이터를 1시간 동안 캐싱
2. **Retry Logic**: API 실패 시 최대 3회 재시도 (exponential backoff)
3. **Fallback**: 모든 재시도 실패 시 정적 환율 사용

```typescript
const FALLBACK_RATES: ExchangeRates = {
  USD_KRW: 1400,
  USD_JPY: 150,
  lastUpdated: Date.now(),
};
```

### 3. Exchange Rate Service

외부 API와 통신하는 서비스 모듈입니다.

#### API Provider

**Primary**: ExchangeRate-API (https://www.exchangerate-api.com/)

- Free tier: 1,500 requests/month
- No API key required for basic usage
- Endpoint: `https://api.exchangerate-api.com/v4/latest/USD`

#### Service Interface

```typescript
interface ExchangeRateService {
  fetchRates(): Promise<ExchangeRates>;
  validateResponse(data: any): boolean;
}
```

#### Response Validation

API 응답의 구조를 검증하여 안전성을 보장합니다:

```typescript
function validateResponse(data: any): boolean {
  return (
    data &&
    typeof data === "object" &&
    data.rates &&
    typeof data.rates.KRW === "number" &&
    typeof data.rates.JPY === "number" &&
    data.rates.KRW > 0 &&
    data.rates.JPY > 0
  );
}
```

### 4. Currency Formatter Utility

통화별 포맷팅 로직을 제공하는 유틸리티입니다.

#### Function Signatures

```typescript
function formatCurrency(amount: number, currency: CurrencyMode): string;

function convertCurrency(
  amountUSD: number,
  targetCurrency: CurrencyMode,
  rates: ExchangeRates
): number;
```

#### Formatting Rules

- **USD**: `$123.45` (2 decimal places)
- **KRW**: `₩172,300` (integer, thousand separators)
- **JPY**: `¥18,517` (integer, thousand separators)

```typescript
const CURRENCY_SYMBOLS = {
  USD: "$",
  KRW: "₩",
  JPY: "¥",
};

const DECIMAL_PLACES = {
  USD: 2,
  KRW: 0,
  JPY: 0,
};
```

## Data Models

### Type Definitions

```typescript
// Currency.ts

export type CurrencyMode = "USD" | "KRW" | "JPY";

export type BillingCycle = "monthly" | "yearly";

export interface ExchangeRates {
  USD_KRW: number;
  USD_JPY: number;
  lastUpdated: number;
}

export interface CurrencyPreference {
  currencyMode: CurrencyMode;
  billingCycle: BillingCycle;
}

export interface ExchangeRateCache {
  rates: ExchangeRates;
  expiresAt: number;
}
```

### Storage Keys

```typescript
const STORAGE_KEYS = {
  CURRENCY_PREFERENCE: "@subhub_currency_preference",
  BILLING_CYCLE_PREFERENCE: "@subhub_billing_cycle_preference",
  EXCHANGE_RATE_CACHE: "@subhub_exchange_rate_cache",
};
```

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: Currency formatting consistency

_For any_ non-negative amount and any currency mode (USD, KRW, JPY), the formatted output should match the currency's formatting rules: USD with $ symbol and 2 decimals, KRW with ₩ symbol and integer with thousand separators, JPY with ¥ symbol and integer with thousand separators.
**Validates: Requirements 1.3, 1.4, 1.5**

### Property 2: Billing cycle calculation

_For any_ set of subscriptions with valid prices, when calculating the total, the yearly amount should equal exactly 12 times the monthly amount.
**Validates: Requirements 2.2, 2.3**

### Property 3: Currency mode invariance

_For any_ dashboard state, when the billing cycle is changed (monthly ↔ yearly), the selected currency mode should remain unchanged.
**Validates: Requirements 2.5**

### Property 4: Subscription filtering

_For any_ list of subscriptions where some have missing or invalid price information, the total calculation should only include subscriptions with valid numeric prices greater than or equal to 0.
**Validates: Requirements 5.3**

### Property 5: Preference persistence

_For any_ valid currency mode or billing cycle selection, saving the preference to AsyncStorage and then retrieving it should return the same value.
**Validates: Requirements 6.1, 6.2**

### Property 6: API response validation

_For any_ API response data, the validation function should return true only if the response contains valid numeric exchange rates for both KRW and JPY that are greater than 0.
**Validates: Requirements 7.3**

## Error Handling

### Error Scenarios and Responses

| Error Scenario             | Detection                 | Response                            | User Impact                         |
| -------------------------- | ------------------------- | ----------------------------------- | ----------------------------------- |
| API timeout (>5s)          | Request timeout           | Use fallback rates                  | Dashboard shows with static rates   |
| API returns invalid data   | Response validation fails | Use fallback rates                  | Dashboard shows with static rates   |
| Network unavailable        | Fetch error               | Use cached or fallback rates        | Dashboard shows with available data |
| Invalid exchange rate (≤0) | Rate validation           | Use fallback rate for that currency | Conversion uses safe fallback       |
| AsyncStorage read failure  | Try-catch on getItem      | Use default preferences             | Dashboard shows with USD/Monthly    |
| AsyncStorage write failure | Try-catch on setItem      | Log error, continue                 | Preferences not persisted           |
| No subscriptions           | Empty array check         | Display $0.00                       | Clear zero state                    |
| All subscriptions invalid  | Filter result empty       | Display $0.00                       | Clear zero state                    |

### Error Logging Strategy

```typescript
interface ErrorLog {
  timestamp: number;
  errorType: string;
  message: string;
  context?: any;
}

function logError(error: ErrorLog): void {
  console.error("[ExpenseDashboard]", {
    time: new Date(error.timestamp).toISOString(),
    type: error.errorType,
    message: error.message,
    context: error.context,
  });
}
```

### Retry Strategy

API 요청 실패 시 exponential backoff를 사용한 재시도:

```typescript
const RETRY_CONFIG = {
  maxAttempts: 3,
  baseDelay: 1000, // 1초
  maxDelay: 5000, // 5초
};

// Retry delays: 1s, 2s, 4s
function getRetryDelay(attempt: number): number {
  return Math.min(
    RETRY_CONFIG.baseDelay * Math.pow(2, attempt),
    RETRY_CONFIG.maxDelay
  );
}
```

## Testing Strategy

### Unit Testing

**Framework**: Jest with React Native Testing Library

**Test Coverage Areas**:

1. **Currency Formatter Tests**

   - USD formatting with various amounts
   - KRW formatting with thousand separators
   - JPY formatting with thousand separators
   - Edge cases: 0, very large numbers, decimals

2. **Calculation Logic Tests**

   - Monthly total calculation
   - Yearly total calculation (monthly \* 12)
   - Filtering subscriptions with invalid prices
   - Empty subscription list handling

3. **Exchange Rate Service Tests**

   - API response validation
   - Fallback rate usage on failure
   - Retry logic with exponential backoff
   - Cache expiration behavior

4. **Component Rendering Tests**
   - Dashboard renders with correct structure
   - Currency buttons render and respond to clicks
   - Billing cycle toggle renders and switches
   - Amount display updates on state changes

### Property-Based Testing

**Framework**: fast-check (JavaScript property-based testing library)

**Configuration**: Each property test should run a minimum of 100 iterations.

**Test Tagging**: Each property-based test must include a comment with the format:
`// Feature: currency-expense-dashboard, Property {number}: {property_text}`

**Property Tests**:

1. **Property 1: Currency formatting consistency**

   - Generate random amounts (0 to 1,000,000)
   - Test all three currency modes
   - Verify format matches rules

2. **Property 2: Billing cycle calculation**

   - Generate random subscription lists
   - Verify yearly = monthly \* 12

3. **Property 3: Currency mode invariance**

   - Generate random initial states
   - Change billing cycle
   - Verify currency mode unchanged

4. **Property 4: Subscription filtering**

   - Generate subscription lists with some invalid prices
   - Verify only valid prices included in total

5. **Property 5: Preference persistence**

   - Generate random preferences
   - Save and retrieve
   - Verify round-trip equality

6. **Property 6: API response validation**
   - Generate various response structures
   - Verify validation correctly identifies valid/invalid responses

### Integration Testing

1. **Full Dashboard Flow**

   - Mount dashboard with mock subscriptions
   - Switch currency modes
   - Switch billing cycles
   - Verify correct amounts displayed

2. **API Integration**

   - Mock API responses
   - Test successful fetch
   - Test failure scenarios
   - Verify fallback behavior

3. **Persistence Integration**
   - Mock AsyncStorage
   - Save preferences
   - Reload component
   - Verify preferences restored

## Performance Considerations

### Optimization Strategies

1. **Memoization**

   - Use `useMemo` for expensive calculations (total amount, conversions)
   - Use `useCallback` for event handlers to prevent unnecessary re-renders

2. **Caching**

   - Cache exchange rates for 1 hour
   - Cache formatted strings for current display state

3. **Lazy Loading**
   - Only fetch exchange rates when dashboard is visible
   - Defer non-critical updates

### Performance Targets

- **Initial Render**: < 100ms
- **Currency Switch**: < 50ms (with animation)
- **Billing Cycle Toggle**: < 50ms (with animation)
- **API Fetch**: < 5s (with timeout)
- **Cache Read**: < 100ms

## Accessibility

### WCAG 2.1 Compliance

1. **Color Contrast**: Minimum 4.5:1 ratio for text
2. **Touch Targets**: Minimum 44x44pt for buttons
3. **Screen Reader Support**: Proper labels for all interactive elements
4. **Keyboard Navigation**: Full keyboard support (web)

### Accessibility Labels

```typescript
const A11Y_LABELS = {
  dashboard: "Total expense dashboard",
  currencyButton: (currency: string) => `Select ${currency} currency`,
  cycleToggle: "Toggle between monthly and yearly view",
  amount: (amount: string, currency: string) =>
    `Total expense: ${amount} ${currency}`,
};
```

## Security Considerations

### Data Validation

1. **Input Sanitization**: Validate all subscription prices before calculation
2. **API Response Validation**: Strict schema validation for exchange rate data
3. **Type Safety**: TypeScript strict mode for compile-time safety

### Privacy

1. **No PII**: Dashboard does not collect or transmit personal information
2. **Local Storage**: Preferences stored locally only
3. **API Calls**: No user data sent to exchange rate API

## Internationalization (i18n)

### Localization Support

Dashboard는 기존 i18n 시스템과 통합됩니다:

```typescript
// locales/en.json
{
  "dashboard": {
    "title": "Total Expenses",
    "monthly": "Monthly",
    "yearly": "Yearly",
    "loading": "Loading exchange rates...",
    "error": "Unable to load exchange rates"
  }
}

// locales/ko.json
{
  "dashboard": {
    "title": "총 지출",
    "monthly": "월간",
    "yearly": "연간",
    "loading": "환율 정보를 불러오는 중...",
    "error": "환율 정보를 불러올 수 없습니다"
  }
}

// locales/ja.json
{
  "dashboard": {
    "title": "総支出",
    "monthly": "月間",
    "yearly": "年間",
    "loading": "為替レートを読み込んでいます...",
    "error": "為替レートを読み込めません"
  }
}
```

## Migration and Rollout Strategy

### Phase 1: Core Implementation (Week 1)

- Implement exchange rate service with fallback
- Create currency formatter utility
- Build useExchangeRate hook

### Phase 2: UI Components (Week 1-2)

- Build ExpenseDashboard component
- Implement currency selector
- Implement billing cycle toggle
- Add animations and transitions

### Phase 3: Integration (Week 2)

- Integrate dashboard into Home screen
- Add preference persistence
- Connect to existing subscription data

### Phase 4: Testing & Polish (Week 2-3)

- Write unit tests
- Write property-based tests
- Conduct integration testing
- Performance optimization
- Accessibility audit

### Rollback Plan

Feature flag를 사용하여 문제 발생 시 즉시 비활성화 가능:

```typescript
// Feature flag in environment or config
const ENABLE_EXPENSE_DASHBOARD = true;

// In Home.tsx
{
  ENABLE_EXPENSE_DASHBOARD && subscriptions.length > 0 && (
    <ExpenseDashboard subscriptions={subscriptions} />
  );
}
```

## Dependencies

### New Dependencies

```json
{
  "dependencies": {
    "fast-check": "^3.15.0"
  }
}
```

### Existing Dependencies (Used)

- `@react-native-async-storage/async-storage`: Preference persistence
- `styled-components`: Component styling
- `react-native`: Core UI components
- `typescript`: Type safety

## Architecture Decision Records (ADR)

### ADR-001: Exchange Rate API Selection

**Context**: 여러 무료 환율 API 중 선택 필요

**Decision**: ExchangeRate-API 사용

**Rationale**:

- 무료 tier에서 월 1,500 요청 제공 (충분함)
- API 키 불필요 (간단한 통합)
- 안정적인 서비스 이력
- 명확한 JSON 응답 구조

**Consequences**:

- 긍정: 빠른 구현, 유지보수 용이
- 부정: 무료 tier 제한, 대체 API로 전환 시 코드 수정 필요

### ADR-002: Property-Based Testing Library

**Context**: JavaScript/TypeScript용 property-based testing 라이브러리 선택

**Decision**: fast-check 사용

**Rationale**:

- JavaScript 생태계에서 가장 성숙한 PBT 라이브러리
- TypeScript 완벽 지원
- 풍부한 generator 제공
- Jest와 원활한 통합

**Consequences**:

- 긍정: 강력한 테스트 커버리지, 엣지 케이스 자동 발견
- 부정: 팀의 PBT 학습 곡선, 테스트 실행 시간 증가 가능

### ADR-003: Caching Strategy

**Context**: 환율 데이터 캐싱 방법 결정

**Decision**: AsyncStorage에 1시간 TTL로 캐싱

**Rationale**:

- 환율은 자주 변하지 않음 (1시간 캐시 충분)
- API 호출 최소화로 성능 향상
- AsyncStorage는 이미 프로젝트에서 사용 중
- 오프라인 지원 가능

**Consequences**:

- 긍정: 빠른 로딩, API 제한 회피, 오프라인 동작
- 부정: 최대 1시간 지연된 환율 정보 가능

## Future Enhancements

### Potential Features (Out of Scope for MVP)

1. **더 많은 통화 지원**: EUR, GBP, CNY 등
2. **커스텀 환율**: 사용자가 수동으로 환율 설정
3. **환율 히스토리**: 과거 환율 추이 차트
4. **예산 알림**: 월간 예산 초과 시 알림
5. **카테고리별 지출**: 카테고리별 총액 표시
6. **지출 트렌드**: 월별/연도별 지출 변화 그래프
7. **다중 통화 구독**: 구독별로 다른 통화 지원
8. **환율 알림**: 환율이 특정 값에 도달하면 알림

### Technical Debt Considerations

1. **API Provider Lock-in**: 현재 단일 API에 의존, 추상화 레이어 추가 고려
2. **Caching Strategy**: 더 정교한 캐시 무효화 전략 필요할 수 있음
3. **Error Handling**: 더 세분화된 에러 타입과 사용자 피드백
4. **Performance Monitoring**: 실제 사용 데이터 기반 최적화

## Appendix

### API Response Example

```json
{
  "result": "success",
  "documentation": "https://www.exchangerate-api.com/docs",
  "terms_of_use": "https://www.exchangerate-api.com/terms",
  "time_last_update_unix": 1702857600,
  "time_last_update_utc": "Mon, 18 Dec 2023 00:00:00 +0000",
  "time_next_update_unix": 1702944000,
  "time_next_update_utc": "Tue, 19 Dec 2023 00:00:00 +0000",
  "base_code": "USD",
  "rates": {
    "USD": 1,
    "KRW": 1305.50,
    "JPY": 142.75,
    "EUR": 0.92,
    ...
  }
}
```

### Component Wireframe

```
┌─────────────────────────────────────────┐
│  Header                                 │
├─────────────────────────────────────────┤
│  AdBanner                               │
├─────────────────────────────────────────┤
│  ┌───────────────────────────────────┐  │
│  │ Total Expenses                    │  │
│  │                                   │  │
│  │ [USD] [KRW] [JPY]  [Mo] [Yr]     │  │
│  │                                   │  │
│  │        $1,234.56                  │  │
│  │                                   │  │
│  └───────────────────────────────────┘  │
├─────────────────────────────────────────┤
│  ┌───────────────────────────────────┐  │
│  │ Netflix                           │  │
│  │ $15.99/mo                         │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │ Spotify                           │  │
│  │ $9.99/mo                          │  │
│  └───────────────────────────────────┘  │
│  ...                                    │
└─────────────────────────────────────────┘
```

### State Machine Diagram

```
[Initial]
    ↓
[Loading Preferences]
    ↓
[Loading Exchange Rates]
    ├─ Success → [Ready]
    └─ Failure → [Using Fallback Rates]
         ↓
      [Ready]
         ↓
    ┌────┴────┐
    ↓         ↓
[Currency    [Billing
 Change]      Cycle
    ↓         Change]
    └────┬────┘
         ↓
    [Recalculate]
         ↓
    [Update Display]
         ↓
    [Save Preferences]
         ↓
      [Ready]
```
