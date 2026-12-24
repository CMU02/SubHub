// 금액 표기·통화 환산 (DESIGN.md "The Money Format Rule"). 화면과 무관한 순수 함수
// - 표시 통화(설정 → 통화): 합계·환산 줄을 원·달러·엔 중 하나로 보여 줌
// - 환율은 모두 "1달러당 그 통화" 값(USD_KRW·USD_JPY·USD_EUR)으로 받아 달러를 거쳐 환산
// - 환율이 없는 통화는 환산하지 않음(null). 예전에는 달러로 취급해 유로가 달러 금액처럼 더해졌음
import type { CurrencyMode, ExchangeRates } from "../types/Currency";

/** 합계를 보여 줄 수 있는 통화 (설정 → 통화) */
export type DisplayCurrency = CurrencyMode;

export const DISPLAY_CURRENCIES: readonly DisplayCurrency[] = ["KRW", "USD", "JPY"];

export const DEFAULT_DISPLAY_CURRENCY: DisplayCurrency = "KRW";

export const isDisplayCurrency = (value: unknown): value is DisplayCurrency =>
  typeof value === "string" && (DISPLAY_CURRENCIES as readonly string[]).includes(value);

const SYMBOLS: Record<string, string> = { KRW: "₩", USD: "$", EUR: "€", JPY: "¥" };
const DECIMALS: Record<string, number> = { KRW: 0, JPY: 0, USD: 2, EUR: 2 };

/** 통화별 소수 자릿수 (원·엔 0, 달러·유로 2). 모르는 통화는 2 */
export const currencyDecimals = (currency: string): number => DECIMALS[currency.toUpperCase()] ?? 2;

/** 통화 기호 (₩ $ € ¥). 모르는 통화는 null */
export const currencySymbol = (currency: string): string | null =>
  SYMBOLS[currency.toUpperCase()] ?? null;

/**
 * 정수 문자열에 천 단위 쉼표 ("13500" → "13,500"). 숫자로만 된 문자열이 아니면("1e+21", "NaN") 그대로.
 * 앞을 내다보는 정규식 하나로 쓰면 긴 입력에서 길이의 제곱으로 느려지므로 세 자리씩 잘라 이음
 */
export const groupThousands = (int: string): string => {
  if (!/^\d+$/.test(int)) return int;
  const groups: string[] = [];
  for (let end = int.length; end > 0; end -= 3) groups.push(int.slice(Math.max(0, end - 3), end));
  return groups.reverse().join(",");
};

/** 천 단위 쉼표만 붙인 숫자 ("81,680"). 접근성 문장과 큰 합계에 사용 */
export const formatNumber = (value: number, decimals = 0): string => {
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, frac] = fixed.split(".");
  const grouped = groupThousands(int);
  const sign = value < 0 && Number(fixed) !== 0 ? "-" : "";
  return `${sign}${grouped}${frac ? `.${frac}` : ""}`;
};

/** 통화 자릿수에 맞춘 숫자만 ("56.33", "81,680"). 합계 블록의 큰 숫자에 사용 */
export const formatFigure = (amount: number, currency: string): string =>
  formatNumber(amount, currencyDecimals(currency));

/** 통화 기호를 앞에 붙인 금액: ₩13,500 / $20.00 / ¥1,200. 모르는 통화는 "1,000 XYZ" */
export const formatMoney = (amount: number, currency: string): string => {
  const code = currency.toUpperCase();
  const symbol = SYMBOLS[code];
  return symbol
    ? `${symbol}${formatFigure(amount, code)}`
    : `${formatFigure(amount, code)} ${code}`;
};

export const formatKrw = (amount: number): string => formatMoney(amount, "KRW");

/** 통화 자릿수로 반올림 (원·엔은 1 단위, 달러·유로는 센트) */
export const roundMoney = (amount: number, currency: string): number => {
  const scale = 10 ** currencyDecimals(currency);
  return Math.round((amount + Math.sign(amount) * Number.EPSILON) * scale) / scale;
};

/** 1달러가 그 통화로 얼마인지. 환율이 없거나 잘못된 값이면 null */
export const unitsPerUsd = (currency: string, rates: ExchangeRates): number | null => {
  const code = currency.toUpperCase();
  const value =
    code === "USD"
      ? 1
      : code === "KRW"
        ? rates.USD_KRW
        : code === "JPY"
          ? rates.USD_JPY
          : code === "EUR"
            ? rates.USD_EUR
            : undefined;
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
};

/** 환산할 수 있는 통화인지 (같은 통화이거나 두 통화 모두 환율이 있음) */
export const canConvert = (from: string, to: string, rates: ExchangeRates): boolean =>
  from.toUpperCase() === to.toUpperCase() ||
  (unitsPerUsd(from, rates) != null && unitsPerUsd(to, rates) != null);

/**
 * from 통화 금액을 to 통화로 환산 (반올림하지 않음). 환율이 없으면 null
 * 예: 20 USD → KRW (1,450원/$) = 29,000
 */
export const convertMoney = (
  amount: number,
  from: string,
  to: string,
  rates: ExchangeRates,
): number | null => {
  if (from.toUpperCase() === to.toUpperCase()) return amount;
  const fromRate = unitsPerUsd(from, rates);
  const toRate = unitsPerUsd(to, rates);
  if (fromRate == null || toRate == null) return null;
  return (amount / fromRate) * toRate;
};

// 환율 안내 표기: 시장 관례대로 앞선 통화를 기준 단위로 둠 ($1 = ₩1,450, ¥100 = ₩967, €1 = $1.09)
const FX_ORDER = ["EUR", "USD", "JPY", "KRW"];
const FX_BASE_UNIT: Record<string, number> = { EUR: 1, USD: 1, JPY: 100, KRW: 1000 };

/** 두 통화 사이 환율 한 쌍 ("$1 = ₩1,450"). 환율이 없으면 null */
export const formatFxPair = (a: string, b: string, rates: ExchangeRates): string | null => {
  const [base, quote] = [a.toUpperCase(), b.toUpperCase()].sort(
    (x, y) => FX_ORDER.indexOf(x) - FX_ORDER.indexOf(y),
  );
  if (base === quote) return null;
  const unit = FX_BASE_UNIT[base] ?? 1;
  const value = convertMoney(unit, base, quote, rates);
  if (value == null) return null;
  const baseLabel = `${currencySymbol(base) ?? `${base} `}${formatNumber(unit)}`;
  // 100 이상은 정수, 그보다 작으면 소수 둘째 자리까지 ($1 = ₩1,450 / €1 = $1.09)
  const quoteNumber = formatNumber(value, value >= 100 ? 0 : 2);
  const quoteLabel = currencySymbol(quote)
    ? `${currencySymbol(quote)}${quoteNumber}`
    : `${quoteNumber} ${quote}`;
  return `${baseLabel} = ${quoteLabel}`;
};

/**
 * 합계에 쓴 환율 목록: 표시 통화와 다른 통화마다 한 쌍 (FX_ORDER 순, 같은 통화는 한 번)
 * 예: 표시 KRW, 원래 통화 USD·JPY → ["$1 = ₩1,450", "¥100 = ₩967"]
 */
export const fxPairs = (
  currencies: readonly string[],
  display: string,
  rates: ExchangeRates,
): string[] => {
  const unique = [...new Set(currencies.map((c) => c.toUpperCase()))]
    .filter((c) => c !== display.toUpperCase())
    .sort((x, y) => FX_ORDER.indexOf(x) - FX_ORDER.indexOf(y));
  return unique
    .map((c) => formatFxPair(c, display, rates))
    .filter((pair): pair is string => pair != null);
};

/**
 * 저장된 통화 설정 → 표시 통화. v1은 "USD"처럼 문자열 그대로 저장했고,
 * CurrencyPreference({ currencyMode }) JSON도 받아 줌. 없거나 알 수 없는 값이면 원화
 */
export const parseDisplayCurrency = (stored: string | null | undefined): DisplayCurrency => {
  const raw = stored?.trim() ?? "";
  if (isDisplayCurrency(raw.toUpperCase())) return raw.toUpperCase() as DisplayCurrency;
  try {
    const mode = (JSON.parse(raw) as { currencyMode?: unknown } | null)?.currencyMode;
    if (typeof mode === "string" && isDisplayCurrency(mode.toUpperCase())) {
      return mode.toUpperCase() as DisplayCurrency;
    }
  } catch {
    // JSON이 아니면 기본값
  }
  return DEFAULT_DISPLAY_CURRENCY;
};
