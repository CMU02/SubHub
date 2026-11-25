// 통화 관련 타입 정의 및 상수

/**
 * 지원하는 통화 모드
 */
export type CurrencyMode = "USD" | "KRW" | "JPY";

/**
 * 청구 주기 타입
 */
export type BillingCycle = "monthly" | "yearly";

/**
 * 환율 정보 인터페이스
 */
export interface ExchangeRates {
  USD_KRW: number;
  USD_JPY: number;
  /** 1달러당 유로. 예전 버전이 남긴 캐시에는 없을 수 있음 (없으면 유로는 환산하지 않음) */
  USD_EUR?: number;
  lastUpdated: number; // timestamp
}

/**
 * 사용자 통화 선호도 인터페이스
 */
export interface CurrencyPreference {
  currencyMode: CurrencyMode;
  billingCycle: BillingCycle;
}

/**
 * 환율 캐시 인터페이스
 */
export interface ExchangeRateCache {
  rates: ExchangeRates;
  expiresAt: number;
}

/**
 * 통화 기호 상수
 */
export const CURRENCY_SYMBOLS: Record<CurrencyMode, string> = {
  USD: "$",
  KRW: "₩",
  JPY: "¥",
};

/**
 * 통화별 소수점 자릿수
 */
export const DECIMAL_PLACES: Record<CurrencyMode, number> = {
  USD: 2,
  KRW: 0,
  JPY: 0,
};

/**
 * AsyncStorage 저장 키
 */
export const STORAGE_KEYS = {
  CURRENCY_PREFERENCE: "@subhub_currency_preference",
  BILLING_CYCLE_PREFERENCE: "@subhub_billing_cycle_preference",
  EXCHANGE_RATE_CACHE: "@subhub_exchange_rate_cache",
} as const;

/**
 * Fallback 환율 (API 실패 시 사용)
 */
export const FALLBACK_RATES: ExchangeRates = {
  USD_KRW: 1400,
  USD_JPY: 150,
  USD_EUR: 0.92,
  lastUpdated: Date.now(),
};

/**
 * 환율 캐시 TTL (1시간)
 */
export const EXCHANGE_RATE_CACHE_TTL = 60 * 60 * 1000; // 1시간 (밀리초)

/**
 * API 재시도 설정
 */
export const RETRY_CONFIG = {
  maxAttempts: 3,
  baseDelay: 1000, // 1초
  maxDelay: 5000, // 5초
} as const;
