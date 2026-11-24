// 금액 표기·원화 환산 (DESIGN.md "The Money Format Rule"). 화면과 무관한 순수 함수
import type { ExchangeRates } from "../types/Currency";

const SYMBOLS: Record<string, string> = { KRW: "₩", USD: "$", EUR: "€", JPY: "¥" };
const DECIMALS: Record<string, number> = { KRW: 0, JPY: 0, USD: 2, EUR: 2 };

/** 통화별 소수 자릿수 (원·엔 0, 달러·유로 2). 모르는 통화는 2 */
export const currencyDecimals = (currency: string): number =>
  DECIMALS[currency.toUpperCase()] ?? 2;

/** 통화 기호 (₩ $ € ¥). 모르는 통화는 null */
export const currencySymbol = (currency: string): string | null =>
  SYMBOLS[currency.toUpperCase()] ?? null;

/** 천 단위 쉼표만 붙인 숫자 ("81,680"). 접근성 문장과 큰 합계에 사용 */
export const formatNumber = (value: number, decimals = 0): string => {
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, frac] = fixed.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const sign = value < 0 && Number(fixed) !== 0 ? "-" : "";
  return `${sign}${grouped}${frac ? `.${frac}` : ""}`;
};

/** 통화 기호를 앞에 붙인 금액: ₩13,500 / $20.00 / ¥1,200. 모르는 통화는 "1,000 XYZ" */
export const formatMoney = (amount: number, currency: string): string => {
  const code = currency.toUpperCase();
  const decimals = DECIMALS[code] ?? 2;
  const symbol = SYMBOLS[code];
  return symbol
    ? `${symbol}${formatNumber(amount, decimals)}`
    : `${formatNumber(amount, decimals)} ${code}`;
};

export const formatKrw = (amount: number): string => formatMoney(amount, "KRW");

/**
 * 원화로 환산. 다른 화면(v1 통화 변환)과 같은 규칙을 따름:
 * USD·JPY는 환율로, 환율이 없는 통화(EUR 등)는 USD로 취급
 */
export const toKrw = (amount: number, currency: string, rates: ExchangeRates): number => {
  switch (currency.toUpperCase()) {
    case "KRW":
      return amount;
    case "JPY":
      return (amount / rates.USD_JPY) * rates.USD_KRW;
    default:
      return amount * rates.USD_KRW;
  }
};
