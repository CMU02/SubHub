// 인기 서비스 목록(프리셋): 응답 검사, 언어별 이름, 가격 고르기, 검색, 분류 묶기, 폼 값 만들기. 화면과 무관한 순수 함수
import type {
  PresetCatalog,
  PresetCurrency,
  PresetLocale,
  PresetNames,
  PresetPlan,
  PresetService,
} from "@subhub/shared";
import { CATEGORY_VALUES } from "../utils/subscriptionOptions";
import type { Weekday } from "./billing";
import { SUBSCRIPTION_COLOR_HEXES } from "./color";
import { currencyDecimals, formatMoney } from "./money";
import {
  type CapturedValues,
  FALLBACK_COLOR,
  FALLBACK_ICON,
  type FormErrorCode,
  SERVICE_NAME_MAX,
  type SubscriptionForm,
  validateForm,
} from "./subscriptionForm";

const PRESET_CURRENCIES: readonly PresetCurrency[] = ["KRW", "USD", "JPY"];

/** 가격 상한(미만). 월 구독료로 있을 수 없는 값과 지수 표기("1e+21")가 되는 값을 막음 */
const PRESET_PRICE_MAX = 1_000_000_000;

/**
 * 가격을 폼의 요금 문자열로 ("13500", "20.00"). 통화의 소수 자릿수로 반올림해
 * 목록에 보이는 금액(formatNumber)과 같게 맞춤
 */
const presetPriceInput = (amount: number, currency: PresetCurrency): string =>
  amount.toFixed(currencyDecimals(currency));

export interface PresetPrice {
  amount: number;
  currency: PresetCurrency;
}

// ---------- 응답 검사 ----------

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

/** 이름: ko는 빈 값이 아닌 문자열이어야 함. en·ja는 공백뿐이 아닌 문자열일 때만 남김 */
export const parseNames = (value: unknown): PresetNames | null => {
  if (!isRecord(value) || !isNonEmptyString(value.ko)) return null;
  const names: PresetNames = { ko: value.ko };
  if (isNonEmptyString(value.en)) names.en = value.en;
  if (isNonEmptyString(value.ja)) names.ja = value.ja;
  return names;
};

/**
 * 가격: 아는 통화(KRW·USD·JPY)만 봄. 값이 없거나 null이면 없는 통화로 보고,
 * 숫자가 아니거나 폼 요금으로 옮길 수 없는 값(통화의 최소 단위로 0이 되는 값,
 * PRESET_PRICE_MAX 이상)이 있으면 요금제 전체를 버림. 가격이 하나도 없어도 버림
 */
export const parsePrices = (value: unknown): PresetPlan["prices"] | null => {
  if (!isRecord(value)) return null;
  const prices: PresetPlan["prices"] = {};
  for (const currency of PRESET_CURRENCIES) {
    const amount = value[currency];
    if (amount == null) continue;
    if (typeof amount !== "number" || !Number.isFinite(amount)) return null;
    if (amount >= PRESET_PRICE_MAX || Number(presetPriceInput(amount, currency)) <= 0) return null;
    prices[currency] = amount;
  }
  return Object.keys(prices).length > 0 ? prices : null;
};

const parsePlan = (value: unknown): PresetPlan | null => {
  if (!isRecord(value) || !isNonEmptyString(value.id)) return null;
  const names = parseNames(value.names);
  const prices = parsePrices(value.prices);
  if (!names || !prices || typeof value.isDefault !== "boolean") return null;
  return { id: value.id, names, prices, isDefault: value.isDefault };
};

/** 색·아이콘·분류는 문자열인지만 봄. 모르는 값은 presetToForm·groupByCategory가 바꿈 */
const parseService = (value: unknown): PresetService | null => {
  if (!isRecord(value) || !isNonEmptyString(value.id)) return null;
  const names = parseNames(value.names);
  if (!names || !Array.isArray(value.aliases) || !Array.isArray(value.plans)) return null;
  const { category, color, icon } = value;
  if (typeof category !== "string" || typeof color !== "string" || typeof icon !== "string") {
    return null;
  }
  const plans = value.plans.map(parsePlan).filter((p): p is PresetPlan => p !== null);
  if (plans.length === 0) return null;
  const aliases = value.aliases.filter((a): a is string => typeof a === "string");
  return { id: value.id, names, aliases, category, color, icon, plans };
};

/**
 * 받은 응답이나 저장본을 목록으로 좁힘. 최상위 모양이 틀리면 null (저장본이 없는 것으로 봄).
 * 모양이 틀린 서비스·요금제는 빼고, 남은 요금제가 없는 서비스도 뺌
 */
export const parsePresetCatalog = (data: unknown): PresetCatalog | null => {
  if (!isRecord(data) || typeof data.version !== "string" || !Array.isArray(data.services)) {
    return null;
  }
  const services = data.services.map(parseService).filter((s): s is PresetService => s !== null);
  return { version: data.version, services };
};

/**
 * 서버에서 받은 응답 검사. 남은 서비스가 0개면 null (받기 실패로 보고 저장본을 그대로 씀).
 * 빈 목록을 저장하면 다음에 열 때 readCachedCatalog가 버리므로, 저장본을 빈 목록으로 덮어쓰지 않게 막음.
 * 일부만 빠진 응답은 남은 서비스로 씀: 새 모양의 행을 모르는 이전 빌드도 아는 서비스는 보여 주게 함
 */
export const parseFetchedCatalog = (data: unknown): PresetCatalog | null => {
  const catalog = parsePresetCatalog(data);
  return catalog && catalog.services.length > 0 ? catalog : null;
};

/**
 * 엄격한 검사: 이 빌드가 빼낸 서비스·요금제가 하나라도 있거나 서비스가 0개면 null.
 * 저장본은 받은 원본 그대로이므로(readCachedCatalog), 이 검사로 이 빌드가 모두 읽었는지 앎
 */
export const parseCachedCatalog = (data: unknown): PresetCatalog | null => {
  const catalog = parsePresetCatalog(data);
  if (
    !catalog ||
    catalog.services.length === 0 ||
    !isRecord(data) ||
    !Array.isArray(data.services)
  ) {
    return null;
  }
  const raw = data.services;
  if (catalog.services.length !== raw.length) return null;
  // 서비스가 모두 남았으면 순서가 그대로이므로 같은 자리끼리 요금제 수를 비교함
  const allPlansKept = catalog.services.every((service, i) => {
    const rawService = raw[i];
    return (
      isRecord(rawService) &&
      Array.isArray(rawService.plans) &&
      rawService.plans.length === service.plans.length
    );
  });
  return allPlansKept ? catalog : null;
};

/** 기기 저장본(받은 원본 그대로)을 읽은 결과 */
export interface CachedCatalog {
  /** 보여 줄 목록. 이 빌드가 모르는 모양의 서비스·요금제는 빠짐 */
  catalog: PresetCatalog;
  /** 빠진 서비스·요금제 없이 모두 읽었는지 (parseCachedCatalog를 통과함) */
  complete: boolean;
}

/**
 * 기기 저장본 읽기. 저장본은 걸러 낸 목록이 아니라 받은 원본이라, 이전 빌드가 몰라서 뺀 행도
 * 그 행을 아는 새 빌드에서는 읽힘. 일부만 읽혀도 아는 서비스는 보여 줌(받기에 실패했을 때 씀).
 * 모양이 틀렸거나 남은 서비스가 없으면 null (저장본이 없는 것으로 보고 새로 받음)
 */
export const readCachedCatalog = (data: unknown): CachedCatalog | null => {
  const catalog = parseFetchedCatalog(data);
  return catalog ? { catalog, complete: parseCachedCatalog(data) !== null } : null;
};

/**
 * 새로 받은 목록으로 화면과 저장본을 바꿀지. 받기에 실패하면 바꾸지 않음.
 * version은 데이터 버전이라 앱이 바뀌어도 그대로일 수 있음 → 저장본이 일부만 읽혔으면 version이 같아도 바꿈
 */
export const shouldReplaceCatalog = (
  cached: CachedCatalog | null,
  fresh: PresetCatalog | null,
): boolean =>
  fresh !== null &&
  (cached === null || !cached.complete || fresh.version !== cached.catalog.version);

// ---------- 이름·가격 ----------

const NAME_ORDER: Record<PresetLocale, readonly PresetLocale[]> = {
  ko: ["ko"],
  en: ["en", "ko"],
  ja: ["ja", "en", "ko"],
};

/** 기기 언어에 맞는 이름. ja는 ja → en → ko, en은 en → ko. 비었거나 공백뿐인 이름은 건너뜀 */
export const presetName = (names: PresetNames, locale: PresetLocale): string => {
  for (const lang of NAME_ORDER[locale]) {
    const name = names[lang];
    if (name?.trim()) return name;
  }
  return names.ko;
};

/** 통화 확인 순서: 표시 통화, 그다음 KRW, USD, JPY */
const currencyOrder = (display: PresetCurrency): PresetCurrency[] => [
  display,
  ...PRESET_CURRENCIES.filter((c) => c !== display),
];

/** 요금제에서 보여 줄 가격. 표시 통화 가격이 없으면 KRW → USD → JPY 중 처음 있는 통화 */
export const pickPlanPrice = (
  plan: Pick<PresetPlan, "prices">,
  display: PresetCurrency,
): PresetPrice | null => {
  for (const currency of currencyOrder(display)) {
    const amount = plan.prices[currency];
    if (amount != null) return { amount, currency };
  }
  return null;
};

/**
 * 목록 행의 "…부터" 가격. 어느 요금제라도 값이 있는 첫 통화를 정하고(순서는 pickPlanPrice와 같음),
 * 그 통화 가격이 있는 요금제 중 가장 싼 값
 */
export const fromPrice = (service: PresetService, display: PresetCurrency): PresetPrice | null => {
  for (const currency of currencyOrder(display)) {
    const amounts = service.plans
      .map((p) => p.prices[currency])
      .filter((a): a is number => a != null);
    if (amounts.length > 0) return { amount: Math.min(...amounts), currency };
  }
  return null;
};

// ---------- 검색·분류 ----------

/** 검색 비교용: 공백을 지우고 소문자로 */
const searchKey = (text: string): string => text.normalize("NFC").replace(/\s+/g, "").toLowerCase();

/** 세 언어 이름과 별칭에서 부분 일치로 찾음. 검색어가 비면 전체 */
export const filterPresets = (services: PresetService[], query: string): PresetService[] => {
  const q = searchKey(query);
  if (!q) return services;
  return services.filter((s) =>
    [s.names.ko, s.names.en, s.names.ja, ...s.aliases].some(
      (text) => text != null && searchKey(text).includes(q),
    ),
  );
};

/** 앱이 아는 분류 키. 모르는 분류는 other */
export const knownCategory = (category: string): string => {
  const key = category.trim().toLowerCase();
  return (CATEGORY_VALUES as readonly string[]).includes(key) ? key : "other";
};

/** CATEGORY_VALUES 순서로 묶음. 빈 묶음은 빼고, 묶음 안에서는 받은 순서를 지킴 */
export const groupByCategory = (
  services: PresetService[],
): { category: string; services: PresetService[] }[] =>
  CATEGORY_VALUES.map((category) => ({
    category: category as string,
    services: services.filter((s) => knownCategory(s.category) === category),
  })).filter((g) => g.services.length > 0);

/**
 * 확인 시트의 요금제 행: 기기 언어 이름과 그 요금제의 가격 ("₩29,000", "$100.00").
 * 가격은 요금제마다 pickPlanPrice로 고름 (환산하지 않음). 받은 순서 그대로
 */
export const presetPlanRows = (
  service: PresetService,
  opts: { locale: PresetLocale; display: PresetCurrency },
): { id: string; name: string; priceLabel: string }[] =>
  service.plans.map((plan) => {
    const price = pickPlanPrice(plan, opts.display);
    return {
      id: plan.id,
      name: presetName(plan.names, opts.locale),
      priceLabel: price ? formatMoney(price.amount, price.currency) : "",
    };
  });

/** 목록 받기 상태 (hooks/usePresetCatalog의 PresetCatalogStatus와 같은 값) */
export type PresetListStatus = "loading" | "ready" | "refreshing" | "error";

/**
 * 목록 화면에 보여 줄 상태. 받은 목록 자체가 비었으면 "검색 결과 없음"으로 보이지 않게 바꿈
 * - ready인데 서비스가 0개: error (불러오지 못함 + [다시 시도] + 직접 입력)
 * - 저장본이 빈 목록이고 새로 받는 중: loading (열 때마다 오류가 잠깐 보이지 않게)
 */
export const presetListStatus = (
  status: PresetListStatus,
  serviceCount: number,
): PresetListStatus => {
  if (serviceCount > 0) return status;
  if (status === "ready") return "error";
  if (status === "refreshing") return "loading";
  return status;
};

/**
 * 처음 고를 요금제: 표시 통화 가격이 있는 isDefault 요금제, 없으면 표시 통화 가격이 있는 첫 요금제.
 * 표시 통화 가격이 있는 요금제가 하나도 없으면 isDefault, 그것도 없으면 첫 요금제.
 * (예: 디즈니+ 기본인 스탠다드는 미국에 없어 USD가 없음 → USD 사용자에겐 USD 요금제를 미리 고름)
 */
export const defaultPlan = (service: PresetService, display: PresetCurrency): PresetPlan => {
  const isDefault = service.plans.find((p) => p.isDefault);
  if (isDefault?.prices[display] != null) return isDefault;
  return service.plans.find((p) => p.prices[display] != null) ?? isDefault ?? service.plans[0];
};

// ---------- 폼 값 ----------

/**
 * 구독 색 10가지 중 하나면 대문자 hex로, 아니면 FALLBACK_COLOR (대소문자 무시).
 * 목록 행 타일도 이 값으로 칠해 저장될 색과 같게 보임
 */
export const presetColor = (color: string): string => {
  const upper = color.trim().toUpperCase();
  return (SUBSCRIPTION_COLOR_HEXES as readonly string[]).includes(upper) ? upper : FALLBACK_COLOR;
};

/** 앱이 아는 아이콘 id면 그대로, 아니면 FALLBACK_ICON. 목록 행 타일도 이 값으로 그림 */
export const presetIcon = (icon: string, isKnownIcon: (id: string) => boolean): string =>
  isKnownIcon(icon) ? icon : FALLBACK_ICON;

/**
 * 고른 서비스·요금제로 구독 폼 값을 만듦. 매월, 결제일·요일은 오늘, 결제 수단은 비움.
 * 통화는 pickPlanPrice가 고른 통화 (표시 통화 가격이 없으면 다른 통화). 가격이 없으면 빈 요금
 */
export const presetToForm = (
  service: PresetService,
  plan: PresetPlan,
  opts: {
    locale: PresetLocale;
    display: PresetCurrency;
    today: Date;
    isKnownIcon: (id: string) => boolean;
  },
): SubscriptionForm => {
  const picked = pickPlanPrice(plan, opts.display);
  const currency = picked?.currency ?? opts.display;
  const price = picked ? presetPriceInput(picked.amount, picked.currency) : "";
  return {
    serviceName: presetName(service.names, opts.locale).trim().slice(0, SERVICE_NAME_MAX),
    category: knownCategory(service.category),
    price,
    currency,
    billingCycle: "monthly",
    paymentDate: String(opts.today.getDate()),
    paymentWeekday: opts.today.getDay() as Weekday,
    paymentMethod: "",
    color: presetColor(service.color),
    icon: presetIcon(service.icon, opts.isKnownIcon),
  };
};

/**
 * 확인 시트의 [더 고치기]로 추가 폼에 넘길 값. 폼은 이 값으로 같은 폼을 다시 만듦 (newSubscriptionForm).
 * 결제일은 검사하지 않고 그대로 넘김. 빈 칸이나 1~31 밖이면 폼이 오늘 날짜로 채우므로,
 * 범위 밖 값은 넘기기 전에 presetEditDayError로 시트에서 막음
 */
export const presetEditParams = (form: SubscriptionForm): CapturedValues => ({
  serviceName: form.serviceName,
  price: form.price,
  currency: form.currency,
  category: form.category,
  color: form.color,
  icon: form.icon,
  paymentDate: form.paymentDate,
});

/**
 * [더 고치기] 전에 확인 시트에 보여 줄 결제일 오류. 범위 밖(0, 32)은 폼이 오류 없이 오늘 날짜로 바꾸므로
 * 사용자가 넣은 값이 조용히 사라지지 않게 시트에서 고치게 함. 빈 칸은 넣은 값이 없어 통과 (폼이 오늘로 채움)
 * 이름·요금 등 다른 칸의 오류는 보지 않음 (폼에서 고침)
 */
export const presetEditDayError = (form: SubscriptionForm): FormErrorCode | undefined =>
  form.paymentDate === "" ? undefined : validateForm(form).paymentDate;
