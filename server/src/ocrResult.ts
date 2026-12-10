// OCR 모델 출력 검증: 모델이 돌려준 JSON을 믿지 않고 허용 범위 안의 값만 OcrResult로 남김
import type {
  OcrBillingCycle,
  OcrCategory,
  OcrCurrency,
  OcrPreset,
  OcrResult,
  PresetCatalog,
} from "@subhub/shared";

const CURRENCIES: readonly OcrCurrency[] = ["KRW", "USD", "EUR", "JPY"];
const BILLING_CYCLES: readonly OcrBillingCycle[] = ["monthly", "yearly", "weekly"];
const CATEGORIES: readonly OcrCategory[] = [
  "streaming",
  "music",
  "cloud",
  "productivity",
  "shopping",
  "other",
];

// 서비스 이름 최대 길이 (글자 단위)
const MAX_NAME_LENGTH = 100;
// 금액 범위: MIN_PRICE 이상, MAX_PRICE 미만. 앱(app/domain/ocr.ts OCR_PRICE_MIN·OCR_PRICE_MAX)과 같은 값.
// 하한이 앱보다 낮으면 서버는 성공(200)으로 보내는데 앱에는 채울 값이 없는 결과가 생김
const MIN_PRICE = 0.01;
const MAX_PRICE = 10_000_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * 모델 응답 내용을 JSON 객체로 바꿈.
 * 객체면 그대로, 문자열이면 <think>…</think>와 ``` 울타리를 지우고 첫 `{`부터 마지막 `}`까지 파싱함.
 * 객체가 아니면 null
 */
export function parseModelJson(content: unknown): Record<string, unknown> | null {
  if (isRecord(content)) return content;
  if (typeof content !== "string") return null;

  const text = content.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/```[a-zA-Z]*/g, "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;

  try {
    const parsed: unknown = JSON.parse(text.slice(start, end + 1));
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

// 앞뒤 공백을 지우고 비면 null. 길면 글자(코드 포인트) 단위로 자름
function toName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  return Array.from(trimmed).slice(0, MAX_NAME_LENGTH).join("");
}

// 금액 문자열 형식: 쉼표 없는 숫자 또는 세 자리씩 묶은 쉼표("17,000"), 소수점 아래는 두 자리까지.
// "9,99"(쉼표 소수점)·"17.000"(점 천 단위)처럼 뜻이 갈리는 형식은 잘못 읽지 않게 받지 않음
const PRICE_STRING = /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/;

// 숫자 또는 PRICE_STRING 형식 문자열을 받음. 유한하고 MIN_PRICE <= x < MAX_PRICE 일 때만
function toPrice(value: unknown): number | null {
  let n: number;
  if (typeof value === "number") {
    n = value;
  } else if (typeof value === "string" && PRICE_STRING.test(value)) {
    n = Number(value.replace(/,/g, ""));
  } else {
    return null;
  }
  return Number.isFinite(n) && n >= MIN_PRICE && n < MAX_PRICE ? n : null;
}

// 대소문자 무시하고 허용 값 중 하나면 그 값(허용 값의 표기)으로
function toEnum<T extends string>(value: unknown, allowed: readonly T[]): T | null {
  if (typeof value !== "string") return null;
  const lower = value.trim().toLowerCase();
  return allowed.find((a) => a.toLowerCase() === lower) ?? null;
}

// "YYYY-MM-DD"이고 실제로 있는 날짜일 때만 (Date.UTC로 되돌려 같은 날인지 확인)
function toDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  const same =
    date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
  return same ? value : null;
}

// 목록에 있는 서비스면 preset을 만듦. planId는 그 서비스의 요금제일 때만 남기고, 아니면 planPrices도 null
function toPreset(serviceId: unknown, planId: unknown, catalog: PresetCatalog): OcrPreset | null {
  if (typeof serviceId !== "string") return null;
  const service = catalog.services.find((s) => s.id === serviceId);
  if (!service) return null;
  const plan =
    typeof planId === "string" ? (service.plans.find((p) => p.id === planId) ?? null) : null;
  return {
    serviceId: service.id,
    planId: plan ? plan.id : null,
    names: { ...service.names },
    category: service.category,
    color: service.color,
    icon: service.icon,
    planPrices: plan ? { ...plan.prices } : null,
  };
}

// 소수 금액은 달러·유로만. 원·엔·통화 미상(앱 기본 KRW)은 앱이 소수점을 버려 1 미만이 0이 되므로 버림
// (그래야 isMeaningful이 false가 되어 대체 모델로 넘어감. 앱 ocrHasValue와 같은 판단)
const DECIMAL_CURRENCIES: ReadonlySet<string> = new Set(["USD", "EUR"]);

function priceFor(price: number | null, currency: string | null): number | null {
  if (price === null) return null;
  return price < 1 && !(currency !== null && DECIMAL_CURRENCIES.has(currency)) ? null : price;
}

/** 모델 출력 객체를 검증해 OcrResult로 바꿈. 범위 밖이거나 목록에 없는 값은 null */
export function toOcrResult(raw: Record<string, unknown>, catalog: PresetCatalog): OcrResult {
  const currency = toEnum(raw.currency, CURRENCIES);
  return {
    serviceName: toName(raw.serviceName),
    price: priceFor(toPrice(raw.price), currency),
    currency,
    billingCycle: toEnum(raw.billingCycle, BILLING_CYCLES),
    paymentDate: toDate(raw.paymentDate),
    category: toEnum(raw.category, CATEGORIES),
    preset: toPreset(raw.presetServiceId, raw.presetPlanId, catalog),
  };
}

/** serviceName·price·preset 중 하나라도 있으면 의미 있는 결과 */
export function isMeaningful(result: OcrResult): boolean {
  return result.serviceName !== null || result.price !== null || result.preset !== null;
}
