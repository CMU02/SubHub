/**
 * 통화 포맷팅 및 변환 유틸리티
 *
 * Requirements: 1.3, 1.4, 1.5
 */

import {
  CURRENCY_SYMBOLS,
  type CurrencyMode,
  DECIMAL_PLACES,
  type ExchangeRates,
} from "../types/Currency";

/**
 * 금액을 지정된 통화 형식으로 포맷팅합니다.
 *
 * @param amount - 포맷팅할 금액
 * @param currency - 통화 모드 (USD, KRW, JPY)
 * @returns 포맷팅된 통화 문자열
 *
 * @example
 * formatCurrency(123.45, "USD") // "$123.45"
 * formatCurrency(172300, "KRW") // "₩172,300"
 * formatCurrency(18517, "JPY") // "¥18,517"
 */
export function formatCurrency(amount: number, currency: CurrencyMode): string {
  const symbol = CURRENCY_SYMBOLS[currency];
  const decimals = DECIMAL_PLACES[currency];

  // 소수점 자릿수에 맞게 반올림
  const roundedAmount = Number(amount.toFixed(decimals));

  // 천 단위 구분자 추가
  const formattedNumber = roundedAmount.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return `${symbol}${formattedNumber}`;
}

/**
 * USD 금액을 대상 통화로 변환합니다.
 *
 * @param amountUSD - USD 금액
 * @param targetCurrency - 변환할 대상 통화
 * @param rates - 환율 정보
 * @returns 변환된 금액
 *
 * @example
 * convertCurrency(100, "KRW", { USD_KRW: 1400, USD_JPY: 150, lastUpdated: Date.now() })
 * // 140000
 */
export function convertCurrency(
  amountUSD: number,
  targetCurrency: CurrencyMode,
  rates: ExchangeRates,
): number {
  // USD는 변환 불필요
  if (targetCurrency === "USD") {
    return amountUSD;
  }

  // 대상 통화로 변환
  if (targetCurrency === "KRW") {
    return amountUSD * rates.USD_KRW;
  }

  if (targetCurrency === "JPY") {
    return amountUSD * rates.USD_JPY;
  }

  // 기본값으로 USD 반환 (타입 안전성을 위해)
  return amountUSD;
}

/**
 * 임의의 통화를 USD로 변환합니다.
 *
 * @param amount - 변환할 금액
 * @param sourceCurrency - 원본 통화
 * @param rates - 환율 정보
 * @returns USD로 변환된 금액
 *
 * @example
 * convertToUSD(1400, "KRW", { USD_KRW: 1400, USD_JPY: 150, lastUpdated: Date.now() })
 * // 1
 */
export function convertToUSD(amount: number, sourceCurrency: string, rates: ExchangeRates): number {
  // 이미 USD면 변환 불필요
  if (sourceCurrency === "USD") {
    return amount;
  }

  // KRW를 USD로 변환
  if (sourceCurrency === "KRW") {
    return amount / rates.USD_KRW;
  }

  // JPY를 USD로 변환
  if (sourceCurrency === "JPY") {
    return amount / rates.USD_JPY;
  }

  // 알 수 없는 통화는 USD로 가정
  return amount;
}
