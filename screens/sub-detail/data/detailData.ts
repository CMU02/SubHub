// screens/sub-detail/data/detailData.ts

// value만 상수로 정의
export const CATEGORY_VALUES = [
  "streaming",
  "music",
  "cloud",
  "productivity",
  "shopping",
  "other",
] as const;

export const CURRENCY_VALUES = ["KRW", "USD", "EUR", "JPY"] as const;

export const BILLING_CYCLE_VALUES = ["monthly", "yearly", "weekly"] as const;

export const PAYMENT_METHOD_VALUES = [
  "credit_card",
  "debit_card",
  "bank_transfer",
  "mobile",
  "other",
] as const;

// t 함수를 받아서 옵션 배열 생성하는 헬퍼 함수
export const getCategories = (t: (key: string) => string) =>
  CATEGORY_VALUES.map((value) => ({
    value,
    label: t(`addSubscription.categories.${value}`),
  }));

export const getCurrencies = (t: (key: string) => string) =>
  CURRENCY_VALUES.map((value) => ({
    value,
    label: t(`addSubscription.currencies.${value}`),
  }));

export const getBillingCycles = (t: (key: string) => string) =>
  BILLING_CYCLE_VALUES.map((value) => ({
    value,
    label: t(`addSubscription.cycles.${value}`),
  }));

export const getPaymentMethods = (t: (key: string) => string) =>
  PAYMENT_METHOD_VALUES.map((value) => ({
    value,
    label: t(`addSubscription.paymentMethods.${value}`),
  }));
