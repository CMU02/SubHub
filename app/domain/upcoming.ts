// 결제 예정 탭 데이터 모델: 달력 칸, 날짜별 결제, 요약 줄 합계, 달력 아래 목록.
// 화면과 무관한 순수 함수 (DESIGN.md "Payment Calendar")

import type { ExchangeRates } from "../types/Currency";
import type { Subscription } from "../types/Subscription";
import { daysBetween, getPaymentDatesInRange, startOfDay } from "./billing";
import { convertMoney, DEFAULT_DISPLAY_CURRENCY, type DisplayCurrency, roundMoney } from "./money";

const FALLBACK_COLOR = "#8E8E93";

/** 달력 한 칸에 이 수까지는 층으로 모두 보여 주고, 넘으면 두 개와 나머지로 묶음 */
const MAX_LAYERS = 3;

/** 달력 한 칸 */
export interface CalendarDay {
  date: Date;
  /** 보고 있는 달의 날짜인지 (앞뒤 달의 날짜는 비워 둠) */
  inMonth: boolean;
}

/** 달력에 올릴 결제 한 번 (주간 결제는 한 달에 여러 번 나옴) */
export interface CalendarPayment {
  /** 구독 id + 날짜 */
  id: string;
  subscriptionId: string;
  subscription: Subscription;
  name: string;
  date: Date;
  /** 원래 통화의 결제 금액 */
  price: number;
  currency: string;
  /** 표시 통화 환산 (합계용). 환율이 없으면 null (합계에서 빠짐) */
  amount: number | null;
  color: string;
  /** 오늘부터 남은 일수. 지난 결제는 음수 */
  daysUntil: number;
}

/** 요약 줄 기간: 이번 달은 오늘부터 남은 결제, 다른 달은 그 달 전체 */
export type MonthPeriod = "current" | "future" | "past";

export interface MonthSummary {
  period: MonthPeriod;
  total: number;
  count: number;
}

/** 날짜 → "2026-11-25" 키 (지역 시간 기준) */
export const dayKey = (date: Date): string =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

export const isSameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/** 그 달의 첫날 */
export const startOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1);

/** 몇 달 앞(음수면 뒤)의 첫날 */
export const addMonths = (month: Date, offset: number): Date =>
  new Date(month.getFullYear(), month.getMonth() + offset, 1);

/** 그 달의 마지막 날 */
const endOfMonth = (month: Date): Date => new Date(month.getFullYear(), month.getMonth() + 1, 0);

/**
 * 일요일에 시작하는 달력 칸. 앞뒤 달의 날짜로 주를 채우며 달에 따라 4~6주
 * (2026년 11월은 1일이 일요일이라 앞 칸 없이 5주, 12월은 11/29·11/30부터 5주)
 */
export const buildMonthGrid = (month: Date): CalendarDay[][] => {
  const first = startOfMonth(month);
  const last = endOfMonth(month);
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());
  const end = new Date(last.getFullYear(), last.getMonth(), last.getDate() + (6 - last.getDay()));
  const weeks: CalendarDay[][] = [];
  for (let cursor = start; cursor <= end; ) {
    const week: CalendarDay[] = [];
    for (let i = 0; i < 7; i++) {
      week.push({ date: cursor, inMonth: cursor.getMonth() === first.getMonth() });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
    }
    weeks.push(week);
  }
  return weeks;
};

const validPrice = (sub: Subscription): boolean =>
  typeof sub.price === "number" && Number.isFinite(sub.price) && sub.price >= 0;

/**
 * 등록한 달보다 앞선 결제는 지어내지 않음.
 * 등록한 달의 지난 결제일은 남겨 둠 (이미 쓰던 구독을 오늘 등록한 경우가 많아서)
 */
const historyStart = (sub: Subscription): Date | null => {
  const created = new Date(sub.createdAt);
  return Number.isNaN(created.getTime()) ? null : startOfMonth(created);
};

/** 그 달에 있는 모든 결제 (날짜 순, 같은 날은 금액 큰 순) */
export const getMonthPayments = (
  subscriptions: readonly Subscription[],
  month: Date,
  {
    today,
    rates,
    display = DEFAULT_DISPLAY_CURRENCY,
  }: { today: Date; rates: ExchangeRates; display?: DisplayCurrency },
): CalendarPayment[] => {
  const base = startOfDay(today);
  const from = startOfMonth(month);
  const to = endOfMonth(month);
  return subscriptions
    .filter(validPrice)
    .flatMap((sub) => {
      const currency = (sub.currency || "KRW").toUpperCase();
      const amount = convertMoney(sub.price, currency, display, rates);
      const since = historyStart(sub);
      const rangeFrom = since && since > from ? since : from;
      return getPaymentDatesInRange(sub, rangeFrom, to).map<CalendarPayment>((date) => ({
        id: `${sub.id}@${dayKey(date)}`,
        subscriptionId: sub.id,
        subscription: sub,
        name: sub.serviceName,
        date,
        price: sub.price,
        currency,
        amount,
        color: sub.color || FALLBACK_COLOR,
        daysUntil: daysBetween(base, date),
      }));
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime() || (b.amount ?? 0) - (a.amount ?? 0));
};

/** 날짜 키별로 묶음 */
export const groupByDay = (
  payments: readonly CalendarPayment[],
): Map<string, CalendarPayment[]> => {
  const map = new Map<string, CalendarPayment[]>();
  for (const p of payments) {
    const key = dayKey(p.date);
    const list = map.get(key);
    if (list) list.push(p);
    else map.set(key, [p]);
  }
  return map;
};

export const monthPeriod = (month: Date, today: Date): MonthPeriod => {
  const diff =
    (month.getFullYear() - today.getFullYear()) * 12 + (month.getMonth() - today.getMonth());
  return diff === 0 ? "current" : diff > 0 ? "future" : "past";
};

/**
 * 달력 아래 목록에 보여 줄 결제
 * - 날을 고르면 그날 결제 (지난 날도)
 * - 고르지 않으면 이번 달은 오늘(포함)부터 남은 결제, 다른 달은 그 달 전체
 */
export const listedPayments = (
  payments: readonly CalendarPayment[],
  month: Date,
  today: Date,
  selected: Date | null,
): readonly CalendarPayment[] => {
  if (selected) return payments.filter((p) => isSameDay(p.date, selected));
  return monthPeriod(month, today) === "current"
    ? payments.filter((p) => p.daysUntil >= 0)
    : payments;
};

/**
 * 결제일 칸을 나누는 색 층 (위에서부터). 홈 블록처럼 세 개까지는 결제마다 한 층,
 * 넘으면 두 층과 나머지 한 층(null)
 */
export const dayLayers = (payments: readonly { color: string }[]): (string | null)[] =>
  payments.length <= MAX_LAYERS
    ? payments.map((p) => p.color)
    : [...payments.slice(0, MAX_LAYERS - 1).map((p) => p.color), null];

/**
 * 요약 줄 합계. 이번 달은 오늘(포함)부터 남은 결제, 다른 달은 그 달 전체.
 * 표시 금액과 맞도록 표시 통화 자릿수로 반올림 (환율이 없는 결제는 금액에서 빠지고 건수에는 셈)
 */
export const summarizeMonth = (
  payments: readonly CalendarPayment[],
  month: Date,
  today: Date,
  display: DisplayCurrency = DEFAULT_DISPLAY_CURRENCY,
): MonthSummary => {
  const period = monthPeriod(month, today);
  const counted = listedPayments(payments, month, today, null);
  return {
    period,
    total: roundMoney(
      counted.reduce((sum, p) => sum + (p.amount ?? 0), 0),
      display,
    ),
    count: counted.length,
  };
};
