// 구독 추가·수정 폼: 저장된 구독 ↔ 입력값, 입력 정리, 검사, 저장할 값 만들기. 화면과 무관한 순수 함수
import type {
  CreateSubscriptionInput,
  Subscription,
  UpdateSubscriptionInput,
} from "../types/Subscription";
import { CATEGORY_VALUES, CURRENCY_VALUES } from "../utils/subscriptionOptions";
import {
  BILLING_CYCLES,
  normalizeBillingCycle,
  resolveWeekday,
  type SubscriptionBillingCycle,
  type Weekday,
} from "./billing";
import { SUBSCRIPTION_COLOR_HEXES } from "./color";
import { currencyDecimals } from "./money";
import { priceChangeOnSave } from "./priceChange";

export const SERVICE_NAME_MAX = 50;
export const FALLBACK_COLOR = "#007AFF";
export const FALLBACK_ICON = "play";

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

// ---------- 구독 추가 ----------

/**
 * 폼을 미리 채울 값. 구독 추가 화면 파라미터로 넘어옴
 * - 사진(OCR): domain/ocr.ts의 ocrToCaptured가 이름·금액·통화·카테고리·색·아이콘과
 *   사진에서 읽은 결제 주기·결제일(매주는 요일)을 만듦
 * - 인기 서비스 목록: 이름·금액·통화·카테고리·색·아이콘·결제일을 넘김
 */
export interface CapturedValues {
  serviceName?: string;
  price?: number | string;
  currency?: string;
  category?: string;
  color?: string;
  icon?: string;
  /** 매월·매년 결제일 (1~31 문자열) */
  paymentDate?: string;
  /** 결제 주기 (monthly·yearly·weekly). 그 밖의 값이면 매월 */
  billingCycle?: string;
  /** 매주 결제 요일 (0=일 … 6=토). 사진은 주기와 상관없이 결제일과 함께 넘김 */
  paymentWeekday?: number;
  /** 결제일·요일을 사진에서 읽었는지. 지금 주기의 칸에 "AI로 채움" 표시를 붙임 */
  paymentDateFromPhoto?: boolean;
}

/** "AI로 채움" 표시를 붙일 수 있는 칸 */
export type AiFilledField = "serviceName" | "category" | "price" | "billingCycle" | "paymentDate";

/**
 * 요금 입력을 마무리: 달러·유로는 소수 둘째 자리까지 채움 ("20" → "20.00", "9.9" → "9.90").
 * 원·엔은 그대로. 비었거나 숫자가 아니면 빈 문자열 (입력 칸을 벗어날 때와 사진 값을 넣을 때 씀)
 */
export const finishPriceInput = (raw: string, currency: string): string => {
  const value = parsePriceInput(raw);
  if (value == null) return "";
  const decimals = currencyDecimals(currency);
  return decimals > 0 ? value.toFixed(decimals) : String(Math.trunc(value));
};

const knownCurrency = (currency: string | undefined): string | null => {
  const code = currency?.trim().toUpperCase() ?? "";
  return (CURRENCY_VALUES as readonly string[]).includes(code) ? code : null;
};

/** 사진에서 읽은 카테고리: 아는 값이면 소문자 키로, 모르는 값은 그대로(직접 입력 카테고리) */
const capturedCategory = (category: string | undefined): string => {
  const value = category?.trim() ?? "";
  const key = value.toLowerCase();
  return (CATEGORY_VALUES as readonly string[]).includes(key) ? key : value;
};

/** 넘어온 색: 구독 색 10가지 중 하나면 대문자 hex로, 아니면 기본 색 */
const capturedColor = (color: string | undefined): string => {
  const hex = color?.trim().toUpperCase() ?? "";
  return (SUBSCRIPTION_COLOR_HEXES as readonly string[]).includes(hex) ? hex : FALLBACK_COLOR;
};

/**
 * 넘어온 결제일: 숫자만 남겨 1~31이면 앞자리 0 없이 ("05" → "5"), 아니면 null (오늘 날짜를 씀)
 * 세 자리 이상은 sanitizeDayInput처럼 두 자리로 자르지 않고 버림 ("123"이 12일로 바뀌지 않게)
 */
const capturedPaymentDate = (paymentDate: string | undefined): string | null => {
  const digits = (paymentDate ?? "").replace(/[^0-9]/g, "");
  if (digits.length > 2) return null;
  const day = Number(sanitizeDayInput(digits));
  return digits && day >= 1 && day <= 31 ? String(day) : null;
};

/** 넘어온 결제 주기: 허용 값이면 그 값, 없거나 모르는 값이면 null (매월을 씀) */
const capturedBillingCycle = (cycle: string | undefined): SubscriptionBillingCycle | null => {
  const value = cycle?.trim().toLowerCase() ?? "";
  return (BILLING_CYCLES as readonly string[]).includes(value)
    ? (value as SubscriptionBillingCycle)
    : null;
};

/** 넘어온 요일: 0~6 정수면 그 값, 아니면 null (오늘 요일을 씀) */
const capturedWeekday = (weekday: number | undefined): Weekday | null =>
  weekday != null && Number.isInteger(weekday) && weekday >= 0 && weekday <= 6
    ? (weekday as Weekday)
    : null;

/** 넘어온 아이콘: 아는 id면 그대로, 모르거나 판별 함수가 없으면 기본 아이콘 */
const capturedIcon = (
  icon: string | undefined,
  isKnownIcon: ((id: string) => boolean) | undefined,
): string => {
  const id = icon?.trim() ?? "";
  return id && isKnownIcon?.(id) === true ? id : FALLBACK_ICON;
};

/**
 * 새 구독 폼. 넘어온 값이 있으면 채우고, 이름·카테고리·금액 중 실제로 채운 칸만 aiFilled에 담음
 * (사진 화면은 못 읽은 값도 price 0 · "KRW" · ""로 넘기므로 값이 있는 칸만 셈)
 * 결제 주기는 허용 값(monthly·yearly·weekly)이 넘어왔을 때만 쓰고 aiFilled에 담음. 아니면 매월
 * 결제일은 넘어온 값이 없거나 1~31이 아니면 오늘, 요일은 0~6이 넘어왔을 때만 그 값이고
 * 아니면 오늘 (가입한 날 추가하는 경우가 많음). 둘 다 주기와 상관없이 채움 (주기를 바꾸면 보임)
 * 결제일(매주는 요일)은 paymentDateFromPhoto이고 지금 주기의 칸에 넘어온 값을 썼을 때만 aiFilled에 담음
 * (인기 서비스 목록에서 고른 결제일은 표시하지 않음). 색·아이콘은 채워도 출처 표시를 붙이지 않음
 * 아이콘은 isKnownIcon이 아는 id일 때만 쓰고, 아니면 기본 아이콘
 * (domain은 components/Icons를 불러올 수 없으므로 판별 함수를 받음. 없으면 넘어온 아이콘을 쓰지 않음)
 */
export const newSubscriptionForm = (
  today: Date,
  captured: CapturedValues = {},
  opts: { isKnownIcon?: (id: string) => boolean } = {},
): { form: SubscriptionForm; aiFilled: AiFilledField[] } => {
  const aiFilled: AiFilledField[] = [];
  const serviceName = captured.serviceName?.trim() ?? "";
  if (serviceName) aiFilled.push("serviceName");

  const category = capturedCategory(captured.category);
  if (category) aiFilled.push("category");

  const currency = knownCurrency(captured.currency) ?? "KRW";
  const rawPrice =
    captured.price == null ? "" : sanitizePriceInput(String(captured.price), currency);
  const priceValue = parsePriceInput(rawPrice);
  const price = priceValue != null && priceValue > 0 ? finishPriceInput(rawPrice, currency) : "";
  if (price) aiFilled.push("price");

  const capturedCycle = capturedBillingCycle(captured.billingCycle);
  if (capturedCycle) aiFilled.push("billingCycle");
  const billingCycle = capturedCycle ?? "monthly";

  const dayFromCaptured = capturedPaymentDate(captured.paymentDate);
  const paymentDate = dayFromCaptured ?? String(today.getDate());
  // 요일은 주기와 상관없이 넘어온 값을 씀 (매월로 시작해도 매주로 바꾸면 사진 요일이 보이게)
  const weekdayFromCaptured = capturedWeekday(captured.paymentWeekday);
  const paymentWeekday = weekdayFromCaptured ?? (today.getDay() as Weekday);
  const usedCapturedDate = billingCycle === "weekly" ? weekdayFromCaptured : dayFromCaptured;
  if (captured.paymentDateFromPhoto === true && usedCapturedDate != null) {
    aiFilled.push("paymentDate");
  }

  return {
    form: {
      serviceName: serviceName.slice(0, SERVICE_NAME_MAX),
      category,
      price,
      // 사진에서 금액을 못 읽었으면 통화도 믿지 않음 (사진 화면 기본값이 KRW)
      currency: price ? currency : "KRW",
      billingCycle,
      paymentDate,
      paymentWeekday,
      paymentMethod: "",
      color: capturedColor(captured.color),
      icon: capturedIcon(captured.icon, opts.isKnownIcon),
    },
    aiFilled,
  };
};

/** 새 구독으로 저장할 값. 검사를 통과한 폼에만 씀. 매주는 요일만, 매월·매년은 결제일만 저장 */
export const buildCreateInput = (form: SubscriptionForm): CreateSubscriptionInput => {
  const weekly = form.billingCycle === "weekly";
  return {
    serviceName: form.serviceName.trim(),
    category: form.category || undefined,
    price: parsePriceInput(form.price) ?? 0,
    currency: form.currency,
    billingCycle: form.billingCycle,
    paymentDate: weekly ? undefined : Number(form.paymentDate),
    paymentWeekday: weekly ? form.paymentWeekday : undefined,
    paymentMethod: form.paymentMethod || undefined,
    color: form.color,
    icon: form.icon,
  };
};

/** 저장소에 넣을 새 구독 레코드 (subscriptionService.createSubscription이 씀) */
export const toNewSubscription = (
  input: CreateSubscriptionInput,
  id: string,
  now: Date = new Date(),
): Subscription => {
  const at = now.toISOString();
  return {
    id,
    userId: "local-user",
    serviceName: input.serviceName,
    category: input.category,
    price: input.price,
    currency: input.currency,
    billingCycle: input.billingCycle,
    paymentDate: input.paymentDate,
    paymentWeekday: input.paymentWeekday,
    paymentMethod: input.paymentMethod,
    imageUrl: input.imageUrl,
    color: input.color,
    icon: input.icon,
    createdAt: at,
    updatedAt: at,
  };
};

// ---------- 색상 직접 입력 ----------

/** HEX 입력 정리: 대문자, 앞에 # 하나, 0-9A-F만, 최대 7자 ("ff5733" → "#FF5733") */
export const normalizeHexInput = (text: string): string => {
  const body = text
    .toUpperCase()
    .replace(/[^0-9A-F]/g, "")
    .slice(0, 6);
  return text.trim() === "" ? "" : `#${body}`;
};

export const isHexColor = (value: string): boolean => /^#[0-9A-F]{6}$/i.test(value);
