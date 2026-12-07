// 구독 값 → 화면 문구 (상세·구독 추가·홈·분석 공용): 카테고리·통화·결제 수단 이름, 환율 안내, 금액 읽기

import { type DisplayCurrency, formatFigure, formatMoney, fxPairs } from "../domain/money";
import type { ExchangeRates } from "../types/Currency";
import { CATEGORY_VALUES, CURRENCY_VALUES, PAYMENT_METHOD_VALUES } from "./subscriptionOptions";

type T = (key: string, params?: Record<string, string>) => string;

export const isKnownValue = (values: readonly string[], value: string | undefined): boolean =>
  !!value && values.includes(value);

/** 아는 카테고리는 번역 이름, 예전에 직접 입력한 카테고리는 그대로 */
export const categoryLabel = (value: string | undefined, t: T): string => {
  const v = value?.trim();
  if (!v) return "";
  return isKnownValue(CATEGORY_VALUES, v.toLowerCase())
    ? t(`addSubscription.categories.${v.toLowerCase()}`)
    : v;
};

/** "달러 (USD)" */
export const currencyLabel = (code: string, t: T): string =>
  isKnownValue(CURRENCY_VALUES, code) ? t(`addSubscription.currencies.${code}`) : code;

export const methodLabel = (value: string | undefined, t: T): string =>
  !value
    ? ""
    : isKnownValue(PAYMENT_METHOD_VALUES, value)
      ? t(`addSubscription.paymentMethods.${value}`)
      : value;

/** 금액 접근성 문장: "81,680원" / "56.33달러" / "1,500엔". 모르는 통화는 "5.00 GBP" */
export const spokenMoney = (amount: number, currency: string, t: T): string => {
  const unit = currency.toLowerCase();
  return ["krw", "usd", "eur", "jpy"].includes(unit)
    ? t(`detail.a11y.${unit}`, { amount: formatFigure(amount, currency) })
    : formatMoney(amount, currency);
};

/**
 * 구독 한 개의 환율 안내 (상세·구독 추가): 원래 통화가 표시 통화와 다를 때 "환율 $1 = ₩1,450 기준".
 * 같으면 없음, 환율이 없으면 환산하지 않는다고 알림
 */
export const fxNoteFor = (
  currency: string,
  display: DisplayCurrency,
  rates: ExchangeRates,
  t: T,
): string | undefined => {
  if (currency.toUpperCase() === display) return undefined;
  const pairs = fxPairs([currency], display, rates);
  return pairs.length ? t("home.fxNote", { rates: pairs.join(" · ") }) : t("home.fxMissing");
};

/**
 * 합계의 환율 안내 (홈·분석): 합계에 쓴 환율 쌍 + 환율이 없어 뺀 통화.
 * 예: "환율 $1 = ₩1,450 · ¥100 = ₩967 기준"
 */
export const totalsFxNote = (
  model: {
    foreignCurrencies: readonly string[];
    excludedCurrencies: readonly string[];
    display: DisplayCurrency;
  },
  rates: ExchangeRates,
  t: T,
): string | undefined => {
  const pairs = fxPairs(model.foreignCurrencies, model.display, rates);
  const lines = [
    pairs.length ? t("home.fxNote", { rates: pairs.join(" · ") }) : null,
    model.excludedCurrencies.length
      ? t("home.fxExcluded", { currencies: model.excludedCurrencies.join(", ") })
      : null,
  ].filter((line): line is string => line != null);
  return lines.length ? lines.join("\n") : undefined;
};
