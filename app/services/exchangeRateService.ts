/**
 * Exchange Rate Service
 * 외부 API로부터 환율 데이터를 가져오고 검증하는 서비스
 */

import type { ExchangeRates } from "../types/Currency";

// Fallback 환율 상수 (API 실패 시 사용)
export const FALLBACK_RATES: ExchangeRates = {
  USD_KRW: 1400,
  USD_JPY: 150,
  USD_EUR: 0.92,
  lastUpdated: Date.now(),
};

// Retry 설정
const RETRY_CONFIG = {
  maxAttempts: 3,
  baseDelay: 1000, // 1초
  maxDelay: 5000, // 5초
};

// API 엔드포인트
const API_ENDPOINT = "https://api.exchangerate-api.com/v4/latest/USD";

/**
 * API 응답 구조 검증
 * @param data API 응답 데이터
 * @returns 유효한 응답인지 여부
 */
export function validateResponse(data: unknown): boolean {
  if (typeof data !== "object" || data === null) return false;
  const rates = (data as { rates?: unknown }).rates;
  if (typeof rates !== "object" || rates === null) return false;
  const { KRW, JPY } = rates as { KRW?: unknown; JPY?: unknown };
  return typeof KRW === "number" && typeof JPY === "number" && KRW > 0 && JPY > 0;
}

/**
 * Retry 지연 시간 계산 (exponential backoff)
 * @param attempt 현재 시도 횟수 (0부터 시작)
 * @returns 지연 시간 (밀리초)
 */
function getRetryDelay(attempt: number): number {
  return Math.min(RETRY_CONFIG.baseDelay * 2 ** attempt, RETRY_CONFIG.maxDelay);
}

/**
 * 지정된 시간만큼 대기
 * @param ms 대기 시간 (밀리초)
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 환율 데이터를 API로부터 가져오기 (단일 시도)
 * @returns 환율 데이터
 * @throws API 요청 실패 시 에러
 */
async function fetchRatesOnce(): Promise<ExchangeRates> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000); // 5초 타임아웃

  try {
    const response = await fetch(API_ENDPOINT, {
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (!validateResponse(data)) {
      throw new Error("Invalid API response structure");
    }

    // 유로는 있으면 함께 받음 (없어도 원·엔 환율만으로 동작)
    const eur = data.rates.EUR;
    return {
      USD_KRW: data.rates.KRW,
      USD_JPY: data.rates.JPY,
      ...(typeof eur === "number" && eur > 0 ? { USD_EUR: eur } : null),
      lastUpdated: Date.now(),
    };
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

/**
 * 환율 데이터를 API로부터 가져오기 (retry 로직 포함)
 * @returns 환율 데이터 (실패 시 fallback 환율 반환)
 */
export async function fetchRates(): Promise<ExchangeRates> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < RETRY_CONFIG.maxAttempts; attempt++) {
    try {
      // 첫 시도가 아니면 지연 후 재시도
      if (attempt > 0) {
        const delay = getRetryDelay(attempt - 1);
        if (__DEV__) {
          console.log(
            `[ExchangeRateService] Retrying in ${delay}ms (attempt ${
              attempt + 1
            }/${RETRY_CONFIG.maxAttempts})`,
          );
        }
        await sleep(delay);
      }

      const rates = await fetchRatesOnce();

      // 성공 시 로그 출력
      if (attempt > 0 && __DEV__) {
        console.log(
          `[ExchangeRateService] Successfully fetched rates after ${attempt + 1} attempts`,
        );
      }

      return rates;
    } catch (error) {
      lastError = error as Error;
      console.error(`[ExchangeRateService] Attempt ${attempt + 1} failed:`, error);
    }
  }

  // 모든 재시도 실패 시 fallback 환율 사용
  console.warn("[ExchangeRateService] All retry attempts failed, using fallback rates");
  console.error("[ExchangeRateService] Last error:", lastError);

  return {
    ...FALLBACK_RATES,
    lastUpdated: Date.now(),
  };
}

/**
 * Exchange Rate Service 인터페이스
 */
export const ExchangeRateService = {
  fetchRates,
  validateResponse,
  FALLBACK_RATES,
};

export default ExchangeRateService;
