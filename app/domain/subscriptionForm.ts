// 구독 수정 폼: 저장된 구독 ↔ 입력값, 입력 정리, 검사, 저장할 값 만들기. 화면과 무관한 순수 함수
import type { Subscription, UpdateSubscriptionInput } from "../types/Subscription";
import {
  normalizeBillingCycle,
  resolveWeekday,
  type SubscriptionBillingCycle,
  type Weekday,
} from "./billing";
import { currencyDecimals } from "./money";
import { priceChangeOnSave } from "./priceChange";

export const SERVICE_NAME_MAX = 50;
const FALLBACK_COLOR = "#007AFF";
const FALLBACK_ICON = "play";

export interface SubscriptionForm {
  serviceName: string;
  category: string;
  /** 입력 중인 요금 (쉼표 없는 숫자 문자열, 달러·유로는 소수점 둘째 자리까지) */
  price: string;
  currency: string;
  billingCycle: SubscriptionBillingCycle;
  /** 매월·매년 결제일 입력 (1~31) */
  paymentDate: string;
  /** 매주 결제 요일 (0=일 … 6=토) */
  paymentWeekday: Weekday;
  paymentMethod: string;
  color: string;
  icon: string;
}

export type FormErrorCode =
  | "serviceNameRequired"
  | "serviceNameTooLong"
  | "priceInvalid"
  | "pricePositive"
  | "paymentDateRange";

export type FormErrors = Partial<Record<"serviceName" | "price" | "paymentDate", FormErrorCode>>;

/** 저장된 금액을 입력 문자열로 ("13500", "20", "9.99") */
const priceToInput = (price: number, currency: string): string => {
  if (!Number.isFinite(price)) return "";
  const decimals = currencyDecimals(currency);
  const fixed = price.toFixed(decimals);
  // 입력 칸에서는 끝의 0을 지움 ("20.00" → "20", "9.90" → "9.9")
  return decimals > 0 ? fixed.replace(/\.?0+$/, "") : fixed;
};

export const formFromSubscription = (sub: Subscription): SubscriptionForm => {
  const currency = (sub.currency || "KRW").toUpperCase();
  return {
    serviceName: sub.serviceName,
    category: sub.category ?? "",
    price: priceToInput(sub.price, currency),
    currency,
    billingCycle: normalizeBillingCycle(sub.billingCycle),
    paymentDate: sub.paymentDate ? String(sub.paymentDate) : "",
    // 예전 주간 데이터는 요일이 없으므로 등록한 날의 요일로 채움 (billing.ts와 같은 규칙)
    paymentWeekday: resolveWeekday(sub) ?? 1,
    paymentMethod: sub.paymentMethod ?? "",
    color: sub.color || FALLBACK_COLOR,
    icon: sub.icon || FALLBACK_ICON,
  };
};

/**
 * 요금 입력 정리: 숫자와 소수점 하나만 남기고, 통화의 소수 자릿수를 넘는 자리는 버림.
 * 원·엔은 소수점을 받지 않음. 앞자리 0은 지움 ("007" → "7", "0.5"는 그대로)
 */
export const sanitizePriceInput = (text: string, currency: string): string => {
  const decimals = currencyDecimals(currency);
  const cleaned = text.replace(/[^0-9.]/g, "");
  const [intRaw = "", ...rest] = cleaned.split(".");
  const int = intRaw.replace(/^0+(?=\d)/, "");
  if (decimals === 0 || rest.length === 0) return int;
  const frac = rest.join("").slice(0, decimals);
  return `${int || "0"}.${frac}`;
};

/** 입력 중인 요금에 천 단위 쉼표 ("13500" → "13,500", "1234.5" → "1,234.5", "20." 그대로) */
export const formatPriceInput = (raw: string): string => {
  if (!raw) return "";
  const [int, frac] = raw.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return frac === undefined ? grouped : `${grouped}.${frac}`;
};

/** 입력 문자열을 금액으로. 숫자가 아니면 null */
export const parsePriceInput = (raw: string): number | null => {
  if (!raw || raw === ".") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
};

/** 결제일 입력 정리: 숫자 두 자리까지 */
export const sanitizeDayInput = (text: string): string => text.replace(/[^0-9]/g, "").slice(0, 2);

export const validateForm = (form: SubscriptionForm): FormErrors => {
  const errors: FormErrors = {};
  const name = form.serviceName.trim();
  if (!name) errors.serviceName = "serviceNameRequired";
  else if (name.length > SERVICE_NAME_MAX) errors.serviceName = "serviceNameTooLong";

  const price = parsePriceInput(form.price);
  if (price == null) errors.price = "priceInvalid";
  else if (price <= 0) errors.price = "pricePositive";

  if (form.billingCycle !== "weekly") {
    const day = Number(form.paymentDate);
    if (!form.paymentDate || !Number.isInteger(day) || day < 1 || day > 31) {
      errors.paymentDate = "paymentDateRange";
    }
  }
  return errors;
};

export const hasErrors = (errors: FormErrors): boolean => Object.keys(errors).length > 0;

/**
 * 저장할 값. 검사를 통과한 폼에만 씀.
 * 요금이 바뀌었으면 바뀌기 전 요금과 "아직 확인하지 않음"을 함께 저장 (홈 "요금 변경")
 */
export const buildUpdateInput = (
  form: SubscriptionForm,
  original: Subscription,
  now: Date = new Date(),
): UpdateSubscriptionInput => {
  const price = parsePriceInput(form.price) ?? original.price;
  const weekly = form.billingCycle === "weekly";
  const day = Number(form.paymentDate);
  const input: UpdateSubscriptionInput = {
    serviceName: form.serviceName.trim(),
    category: form.category || undefined,
    price,
    currency: form.currency,
    billingCycle: form.billingCycle,
    // 주간으로 바꿔도 예전 결제일은 남겨 둠 (다시 매월로 바꿀 때 그대로 쓰도록)
    paymentDate: weekly ? original.paymentDate : day,
    paymentWeekday: weekly ? form.paymentWeekday : undefined,
    paymentMethod: form.paymentMethod || undefined,
    color: form.color,
    icon: form.icon,
  };
  const change = priceChangeOnSave(original, { price, currency: form.currency }, now);
  return change ? { ...input, ...change } : input;
};
