# Requirements Document

## Introduction

이 문서는 SubHub 앱에 환율 변환 기능과 총 지출 대시보드를 추가하는 기능에 대한 요구사항을 정의합니다. 사용자는 실시간 환율을 기반으로 구독 서비스의 총 비용을 USD, KRW, JPY 통화로 확인할 수 있으며, 월간/연간 단위로 전환하여 볼 수 있습니다.

## Glossary

- **System**: SubHub 모바일 애플리케이션
- **Dashboard**: 총 지출을 표시하는 UI 컴포넌트
- **Exchange Rate**: 환율, USD를 기준으로 다른 통화로 변환하는 비율
- **Base Currency**: 기준 통화, USD (미국 달러)
- **Target Currency**: 변환 대상 통화 (KRW, JPY)
- **Billing Cycle Toggle**: 월간(Monthly)/연간(Yearly) 표시를 전환하는 UI 컨트롤
- **Currency Mode**: 사용자가 선택한 통화 표시 방식 (USD/KRW/JPY)
- **Fallback Rate**: API 실패 시 사용되는 정적 환율 값

## Requirements

### Requirement 1

**User Story:** As a user, I want to see my total subscription costs in different currencies, so that I can understand my expenses in my preferred currency.

#### Acceptance Criteria

1. WHEN the Dashboard loads THEN the System SHALL fetch exchange rates from an external API within 5 seconds
2. WHEN the exchange rate API request fails THEN the System SHALL use fallback static rates (1 USD = 1400 KRW, 1 USD = 150 JPY)
3. WHEN the user selects USD mode THEN the System SHALL display the total amount in USD format with dollar sign and two decimal places (e.g., $123.45)
4. WHEN the user selects KRW mode THEN the System SHALL convert the USD total to KRW using the current exchange rate and display with won symbol and integer format with thousand separators (e.g., ₩172,300)
5. WHEN the user selects JPY mode THEN the System SHALL convert the USD total to JPY using the current exchange rate and display with yen symbol and integer format with thousand separators (e.g., ¥18,517)

### Requirement 2

**User Story:** As a user, I want to toggle between monthly and yearly expense views, so that I can plan my budget for different time periods.

#### Acceptance Criteria

1. WHEN the Dashboard renders THEN the System SHALL display a toggle control with "Monthly" and "Yearly" options
2. WHEN the user selects "Monthly" THEN the System SHALL display the sum of all monthly subscription costs
3. WHEN the user selects "Yearly" THEN the System SHALL display the monthly total multiplied by 12
4. WHEN the user switches between Monthly and Yearly THEN the System SHALL update the displayed amount within 300 milliseconds with a smooth transition animation
5. WHEN the billing cycle changes THEN the System SHALL maintain the currently selected currency mode

### Requirement 3

**User Story:** As a user, I want the expense dashboard to be visually distinct and easy to read, so that I can quickly understand my total spending.

#### Acceptance Criteria

1. WHEN the Dashboard renders THEN the System SHALL position it between the AdBanner component and the SubscriptionList component
2. WHEN the Dashboard displays the total amount THEN the System SHALL use a font size at least 24pt and bold weight
3. WHEN the Dashboard renders THEN the System SHALL use a card-like design with distinct background color from subscription cards
4. WHEN currency or billing cycle changes THEN the System SHALL apply a fade transition effect lasting 200-300 milliseconds
5. WHEN the Dashboard is visible THEN the System SHALL maintain consistent padding of 16px on all sides

### Requirement 4

**User Story:** As a developer, I want a reusable exchange rate hook, so that currency conversion logic can be used across the application.

#### Acceptance Criteria

1. WHEN the useExchangeRate hook is called THEN the System SHALL return current exchange rates for KRW and JPY against USD
2. WHEN the hook fetches exchange rates THEN the System SHALL cache the rates for 1 hour to minimize API calls
3. WHEN the cached rates expire THEN the System SHALL automatically fetch fresh rates from the API
4. WHEN the API request fails after 3 retry attempts THEN the System SHALL return fallback static rates
5. WHEN the hook is used THEN the System SHALL provide a loading state indicator and error state indicator

### Requirement 5

**User Story:** As a user, I want the dashboard to handle edge cases gracefully, so that I always see accurate information.

#### Acceptance Criteria

1. WHEN there are no subscriptions THEN the System SHALL display the total as 0 in the selected currency format
2. WHEN subscription data is loading THEN the System SHALL display a loading skeleton in the Dashboard area
3. WHEN a subscription has no price information THEN the System SHALL exclude it from the total calculation
4. WHEN the total amount exceeds 999,999 in any currency THEN the System SHALL display it with appropriate thousand separators
5. WHEN the exchange rate is 0 or negative THEN the System SHALL use the fallback static rate instead

### Requirement 6

**User Story:** As a user, I want my currency and billing cycle preferences to persist, so that I don't have to reselect them every time I open the app.

#### Acceptance Criteria

1. WHEN the user selects a currency mode THEN the System SHALL save the preference to AsyncStorage with key `@subhub_currency_preference`
2. WHEN the user selects a billing cycle THEN the System SHALL save the preference to AsyncStorage with key `@subhub_billing_cycle_preference`
3. WHEN the Dashboard loads THEN the System SHALL retrieve and apply saved currency preference within 1 second
4. WHEN the Dashboard loads THEN the System SHALL retrieve and apply saved billing cycle preference within 1 second
5. WHEN no saved preference exists THEN the System SHALL default to USD currency and Monthly billing cycle

### Requirement 7

**User Story:** As a developer, I want the exchange rate API integration to be configurable, so that we can switch providers or update endpoints easily.

#### Acceptance Criteria

1. WHEN the exchange rate service is initialized THEN the System SHALL read the API endpoint from environment configuration
2. WHEN the API key is required THEN the System SHALL read it from environment variables
3. WHEN the API response format changes THEN the System SHALL validate the response structure before using the data
4. WHEN the API returns an error status code THEN the System SHALL log the error with timestamp and error details
5. WHEN switching to a different API provider THEN the System SHALL require changes only to the exchange rate service module
