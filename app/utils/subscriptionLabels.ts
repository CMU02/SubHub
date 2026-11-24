// 구독 값 → 화면 문구 (상세·구독 추가 공용): 카테고리·통화·결제 수단 이름, 환율 안내
import type { ExchangeRates } from "../types/Currency";
import { formatNumber } from "../domain/money";
import { CATEGORY_VALUES, CURRENCY_VALUES, PAYMENT_METHOD_VALUES } from "./subscriptionOptions";

type T = (key: string, params?: Record<string, string>) => string;

export const isKnownValue = (values: readonly string[], value: string | undefined): boolean =>
  !!value && values.includes(value);

/** 아는 카테고리는 번역 이름, 예전에 직접 입력한 카테고리는 그대로 */
export const categoryLabel = (value: string | undefined, t: T): string => {
  const v = value?.trim();
  if (!v) return "";
  return isKnownValue(CATEGORY_VALUES, v.toLowerCase()) ? t(`addSubscription.categories.${v.toLowerCase()}`) : v;
};

/** "달러 (USD)" */
export const currencyLabel = (code: string, t: T): string =>
  isKnownValue(CURRENCY_VALUES, code) ? t(`addSubscription.currencies.${code}`) : code;

export const methodLabel = (value: string | undefined, t: T): string =>
  !value ? "" : isKnownValue(PAYMENT_METHOD_VALUES, value) ? t(`addSubscription.paymentMethods.${value}`) : value;

/** 외화일 때 환율 안내 ("환율 1,450원/$ 기준"). 원화면 없음 */
export const fxNoteFor = (currency: string, rates: ExchangeRates, t: T): string | undefined => {
  if (currency === "KRW") return undefined;
  const rate =
    currency === "JPY"
      ? t("home.fxJpy", { rate: formatNumber(rates.USD_KRW / rates.USD_JPY, 2) })
      : t("home.fxUsd", { rate: formatNumber(rates.USD_KRW) });
  return t("home.fxNote", { rates: rate });
};
