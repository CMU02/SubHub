// 사진 분석(POST /api/ocr) 결과: 서버 응답 모양 검사, 결과 → 구독 추가 폼 시작 값. 화면과 무관한 순수 함수
import type {
  OcrBillingCycle,
  OcrCategory,
  OcrCurrency,
  OcrPreset,
  OcrResult,
  PresetCurrency,
  PresetLocale,
} from "@subhub/shared";
import { BILLING_CYCLES } from "./billing";
import { knownCategory, parseNames, parsePrices, pickPlanPrice, presetName } from "./presets";
import { type CapturedValues, parsePriceInput, sanitizePriceInput } from "./subscriptionForm";

const OCR_CURRENCIES: readonly OcrCurrency[] = ["KRW", "USD", "EUR", "JPY"];
const OCR_CATEGORIES: readonly OcrCategory[] = [
  "streaming",
  "music",
  "cloud",
  "productivity",
  "shopping",
  "other",
];
const PLAN_CURRENCIES: readonly PresetCurrency[] = ["KRW", "USD", "JPY"];

/**
 * 사진 금액 범위. 상한은 서버(server/src/ocrResult.ts MAX_PRICE)와 같음.
 * 하한은 통화의 가장 작은 단위(0.01). 이보다 작거나 상한 이상이면 String()이 지수 표기
 * ("1e-7", "1e+21")가 되어 폼에서 숫자만 남은 엉뚱한 금액("17", "121")으로 바뀔 수 있음
 */
const OCR_PRICE_MIN = 0.01;
const OCR_PRICE_MAX = 10_000_000;

/** 결과 객체에 꼭 있어야 하는 키 (값은 null이어도 됨) */
const RESULT_KEYS = [
  "serviceName",
  "price",
  "currency",
  "billingCycle",
  "paymentDate",
  "category",
  "preset",
] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

/** 허용 값 중 하나면 그 값, 아니면 null (서버가 이미 표기를 맞춰 보내므로 그대로 비교) */
const oneOf = <T extends string>(value: unknown, allowed: readonly T[]): T | null =>
  (allowed as readonly unknown[]).includes(value) ? (value as T) : null;

/** "YYYY-MM-DD"를 로컬 날짜로. 형식이 틀리거나 없는 날짜("2026-02-30")면 null */
const parseLocalDate = (value: unknown): Date | null => {
  if (typeof value !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  // new Date("YYYY-MM-DD")는 UTC 자정이라 시간대에 따라 하루 밀리므로 로컬 날짜로 만듦
  const date = new Date(y, mo - 1, d);
  const same = date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d;
  return same ? date : null;
};

/**
 * 인기 서비스 값 검사. 모양이 틀리면 preset 전체를 null로.
 * 요금제 가격이 틀렸거나 planId가 없으면 planId·planPrices만 null (서비스는 맞은 것으로 봄)
 */
const parsePreset = (value: unknown): OcrPreset | null => {
  if (!isRecord(value) || !isNonEmptyString(value.serviceId)) return null;
  const names = parseNames(value.names);
  const { category, color, icon } = value;
  if (!names || typeof category !== "string" || typeof color !== "string") return null;
  if (typeof icon !== "string") return null;
  const planId = isNonEmptyString(value.planId) ? value.planId : null;
  const planPrices = planId ? parsePrices(value.planPrices) : null;
  return {
    serviceId: value.serviceId,
    planId: planPrices ? planId : null,
    names,
    category,
    color,
    icon,
    planPrices,
  };
};

/**
 * 서버 응답(200 몸체) 모양 검사. 객체가 아니거나 결과 키가 하나라도 없으면 null ({ error }도 null).
 * 허용 밖 값(문자열 금액, 0.01 미만·1천만 이상 금액, 모르는 통화·주기·분류, 없는 날짜, 틀린 preset)은 null로 바꿈
 */
export const parseOcrResult = (data: unknown): OcrResult | null => {
  if (!isRecord(data) || !RESULT_KEYS.every((key) => key in data)) return null;
  const { price } = data;
  return {
    serviceName: isNonEmptyString(data.serviceName) ? data.serviceName.trim() : null,
    price:
      typeof price === "number" && price >= OCR_PRICE_MIN && price < OCR_PRICE_MAX ? price : null,
    currency: oneOf(data.currency, OCR_CURRENCIES),
    billingCycle: oneOf(data.billingCycle, BILLING_CYCLES as readonly OcrBillingCycle[]),
    paymentDate: parseLocalDate(data.paymentDate) ? (data.paymentDate as string) : null,
    category: oneOf(data.category, OCR_CATEGORIES),
    preset: parsePreset(data.preset),
  };
};

/**
 * 구독 추가 폼에 이름이나 금액을 채울 수 있는 결과인지. 아니면 성공으로 보지 않음 (AI 촬영 횟수를 줄이지 않게).
 * - 이름: 사진의 serviceName 또는 preset 이름
 * - 금액: 폼과 같은 방식(newSubscriptionForm)으로 통화 자릿수에 맞춰 잘랐을 때 0보다 큰 금액.
 *   원·엔은 소수점을 받지 않아 1 미만 금액은 비게 되고, 통화가 없으면 폼 기본값 KRW로 봄
 * (preset이 없으면 요금제 가격도 없으므로 금액은 사진 값만 봄)
 */
export const ocrHasValue = (result: OcrResult): boolean => {
  if (result.serviceName !== null || result.preset !== null) return true;
  if (result.price === null) return false;
  const value = parsePriceInput(sanitizePriceInput(String(result.price), result.currency ?? "KRW"));
  return value !== null && value > 0;
};

/**
 * 사진에 금액이 없을 때 쓸 요금제 가격. 요금제 가격은 모두 매월 기준이라 주기가 매월이거나 없을 때만.
 * 사진에서 읽은 통화의 가격이 있으면 그 통화, 아니면 표시 통화 기준(pickPlanPrice).
 * planId가 없으면(서비스만 맞음) 기본 요금제로 추정하지 않고 null
 */
const planPrice = (
  result: OcrResult,
  display: PresetCurrency,
): { amount: number; currency: string } | null => {
  const prices = result.preset?.planPrices;
  if (!result.preset?.planId || !prices) return null;
  if (result.billingCycle !== null && result.billingCycle !== "monthly") return null;
  const photoCurrency = oneOf(result.currency, PLAN_CURRENCIES);
  const photoAmount = photoCurrency ? prices[photoCurrency] : undefined;
  if (photoCurrency && photoAmount != null) return { amount: photoAmount, currency: photoCurrency };
  return pickPlanPrice({ prices }, display);
};

/**
 * 분석 결과 → 구독 추가 폼 시작 값 (newSubscriptionForm이 받음). 없는 값은 키를 넣지 않음.
 * - preset이 있으면 이름(앱 언어)·분류·색·아이콘은 preset에서 (모르는 분류는 other.
 *   모르는 색·아이콘은 newSubscriptionForm이 기본값으로 바꿈), 없으면 사진의 이름·분류
 * - 금액은 사진 값과 그 통화. 사진에 금액이 없으면 요금제 가격(planPrice)
 * - 결제일은 날짜의 일과 요일을 함께 넘김. 폼은 매월·매년(또는 주기 없음)이면 일, 매주면 요일을
 *   보여 주고, 주기를 바꾸면 나머지 값이 보임. 사진에서 읽었다고 표시
 * - 매년 결제는 일만 넘김 (달은 등록한 달을 쓰는 기존 한계, domain/billing.ts)
 */
export const ocrToCaptured = (
  result: OcrResult,
  opts: { locale: PresetLocale; display: PresetCurrency },
): CapturedValues => {
  const captured: CapturedValues = {};
  const { preset } = result;
  if (preset) {
    captured.serviceName = presetName(preset.names, opts.locale);
    captured.category = knownCategory(preset.category);
    captured.color = preset.color;
    captured.icon = preset.icon;
  } else {
    if (result.serviceName) captured.serviceName = result.serviceName;
    if (result.category) captured.category = result.category;
  }

  if (result.price != null) {
    captured.price = result.price;
    if (result.currency) captured.currency = result.currency;
  } else {
    const picked = planPrice(result, opts.display);
    if (picked) {
      captured.price = picked.amount;
      captured.currency = picked.currency;
    }
  }

  if (result.billingCycle) captured.billingCycle = result.billingCycle;

  const date = parseLocalDate(result.paymentDate);
  if (date) {
    // 주기와 상관없이 날짜(일)와 요일을 함께 넘김. 사용자가 주기를 바꿔도
    // "AI로 채움" 표시가 남은 칸에 오늘이 아닌 사진 값이 보이게
    captured.paymentDate = String(date.getDate());
    captured.paymentWeekday = date.getDay();
    captured.paymentDateFromPhoto = true;
  }
  return captured;
};
