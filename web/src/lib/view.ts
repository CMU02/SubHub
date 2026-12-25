// 예시 구독을 화면에 쓸 문자열로 바꿈. 빌드할 때 서버에서만 계산해 브라우저와 표기가 어긋나지 않게 함
import type { Locale } from "@/content/locales";
import { SERVICES, type Service, type ServiceIcon, TODAY } from "@/content/services";

const DAY_MS = 24 * 60 * 60 * 1000;

const CURRENCY: Record<Locale, { symbol: string; digits: number }> = {
  ko: { symbol: "₩", digits: 0 },
  en: { symbol: "$", digits: 2 },
  ja: { symbol: "¥", digits: 0 },
};

const INTL_LOCALE: Record<Locale, string> = { ko: "ko-KR", en: "en-US", ja: "ja-JP" };

/** 문구의 {자리}를 값으로 바꿈 */
export const fill = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (whole, key: string) => String(values[key] ?? whole));

const formatNumber = (locale: Locale, value: number): string => {
  const { digits } = CURRENCY[locale];
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
};

export const formatMoney = (locale: Locale, value: number): string =>
  CURRENCY[locale].symbol + formatNumber(locale, value);

/** 달러는 센트로 더해 소수 오차를 없앰 */
const sumPrices = (services: readonly Service[]): number =>
  services.reduce((cents, s) => cents + Math.round(s.price * 100), 0) / 100;

const formatDate = (
  locale: Locale,
  date: string,
  options: Pick<Intl.DateTimeFormatOptions, "weekday" | "year"> = {},
): string =>
  new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    month: locale === "en" ? "short" : "long",
    day: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${date}T00:00:00Z`));

export interface PieceView {
  id: string;
  name: string;
  value: number;
  color: string;
  icon: ServiceIcon;
  amount: string;
  date: string;
  dateLong: string;
  /** "D-12" */
  dday: string;
}

export const pieceViews = (locale: Locale): PieceView[] =>
  SERVICES[locale].map((s) => ({
    id: s.id,
    name: s.name,
    value: s.price,
    color: s.color,
    icon: s.icon,
    amount: formatMoney(locale, s.price),
    date: formatDate(locale, s.date),
    dateLong: formatDate(locale, s.date, { weekday: locale === "ko" ? "long" : "short" }),
    dday: `D-${(Date.parse(s.date) - Date.parse(TODAY)) / DAY_MS}`,
  }));

export interface UntilView {
  id: string;
  label: string;
  figure: string;
  percent: number;
  share: string;
}

/** 결제일 순으로, 그날까지 빠져나갈 금액과 합계에서 차지하는 비율 */
export const untilViews = (locale: Locale, copy: { until: string; share: string }): UntilView[] => {
  const services = SERVICES[locale];
  const total = sumPrices(services);
  return services.map((s, i) => {
    const amount = sumPrices(services.slice(0, i + 1));
    const percent = Math.round((amount / total) * 100);
    return {
      id: s.id,
      label: fill(copy.until, { date: formatDate(locale, s.date) }),
      figure: formatNumber(locale, amount),
      percent,
      share: fill(copy.share, { percent }),
    };
  });
};

export const totals = (locale: Locale) => {
  const month = sumPrices(SERVICES[locale]);
  return {
    symbol: CURRENCY[locale].symbol,
    figure: formatNumber(locale, month),
    month: formatMoney(locale, month),
    year: formatMoney(locale, month * 12),
    count: SERVICES[locale].length,
  };
};

export interface BarView {
  id: string;
  name: string;
  color: string;
  icon: ServiceIcon;
  amount: string;
  percent: string;
  /** 가장 비싼 구독을 1로 본 높이 */
  ratio: number;
}

/** 비싼 순서의 막대와 상위 3개의 비율 */
export const spending = (locale: Locale): { bars: BarView[]; topPercent: number } => {
  const sorted = [...SERVICES[locale]].sort((a, b) => b.price - a.price);
  const total = sumPrices(sorted);
  return {
    bars: sorted.map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      icon: s.icon,
      amount: formatMoney(locale, s.price),
      percent: `${((s.price / total) * 100).toFixed(1)}%`,
      ratio: s.price / sorted[0].price,
    })),
    topPercent: Math.round((sumPrices(sorted.slice(0, 3)) / total) * 100),
  };
};

/** 영수증에 적는 지난 결제일. 다음 결제일의 한 달 전 */
export const receiptDate = (locale: Locale, date: string): string => {
  const [year, month, day] = date.split("-").map(Number);
  const last = new Date(Date.UTC(year, month - 2, day)).toISOString().slice(0, 10);
  if (locale === "ko") return `${last.replaceAll("-", ". ").replace(/\. 0/g, ". ")}.`;
  return formatDate(locale, last, { year: "numeric" });
};
