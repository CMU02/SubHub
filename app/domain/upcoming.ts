// 결제 예정 탭 데이터 모델: 달력 칸, 날짜별 결제, 요약 줄 합계, 선택한 주의 노선 구간.
// 화면과 무관한 순수 함수 (DESIGN.md "Upcoming Calendar and Stop Card")

import type { ExchangeRates } from "../types/Currency";
import type { Subscription } from "../types/Subscription";
import { daysBetween, getPaymentDatesInRange, startOfDay } from "./billing";
import { convertMoney, DEFAULT_DISPLAY_CURRENCY, type DisplayCurrency, roundMoney } from "./money";

const FALLBACK_COLOR = "#8E8E93";

/** 달력 한 칸 */
export interface CalendarDay {
  date: Date;
  /** 보고 있는 달의 날짜인지 (앞뒤 달의 날짜는 흐리게, 결제 점 없이) */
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

/** 선택한 날의 결제가 어떤 상태인지 (정류장 카드 상세 줄) */
export type PaymentStatus = "past" | "today" | "soon" | "later";

/** "곧 결제"로 부르는 기간 (D-7까지). 제품의 "7일 이내 결제 예정"과 같은 기준 */
export const SOON_DAYS = 7;

/** 선택한 주의 노선 구간 (열 번호 0=일요일 … 6=토요일) */
export interface WeekRoute {
  /** 구간 시작 열 */
  startCol: number;
  /** 구간 끝 열 (마지막 결제일) */
  endCol: number;
  /** 오늘 링에서 시작하는지 (오늘이 그 주에 있을 때) */
  fromToday: boolean;
  /** 작은 정류장 링을 그릴 열 (오늘 이후 결제일) */
  stopCols: number[];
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
  const counted = period === "current" ? payments.filter((p) => p.daysUntil >= 0) : payments;
  return {
    period,
    total: roundMoney(
      counted.reduce((sum, p) => sum + (p.amount ?? 0), 0),
      display,
    ),
    count: counted.length,
  };
};

/**
 * 달을 열었을 때 처음 선택할 날
 * - 이번 달: 오늘 이후(오늘 포함) 가장 가까운 결제일, 없으면 오늘
 * - 다른 달: 그 달의 첫 결제일, 없으면 1일
 */
export const defaultSelectedDate = (
  payments: readonly CalendarPayment[],
  month: Date,
  today: Date,
): Date => {
  const base = startOfDay(today);
  if (monthPeriod(month, base) === "current") {
    return payments.find((p) => p.daysUntil >= 0)?.date ?? base;
  }
  return payments[0]?.date ?? startOfMonth(month);
};

/** 정류장 카드 상세 줄의 상태: 지난 결제 / 오늘 결제 / 곧 결제(D-7까지) / 다음 주기 */
export const paymentStatus = (daysUntil: number): PaymentStatus =>
  daysUntil < 0 ? "past" : daysUntil === 0 ? "today" : daysUntil <= SOON_DAYS ? "soon" : "later";

/**
 * 선택한 주의 노선 구간: 그 주의 앞으로 올 결제일을 잇는 4pt 선.
 * - 오늘이 그 주에 있으면 오늘 링에서 시작
 * - 지난 결제일과 앞뒤 달의 날짜는 잇지 않음
 * - 이을 결제일이 없으면 null. 결제일이 하나뿐이고 오늘이 그 주에 없으면 선 없이 링만 (startCol === endCol)
 */
export const selectedWeekRoute = (
  week: readonly CalendarDay[],
  paymentsByDay: ReadonlyMap<string, readonly CalendarPayment[]>,
  today: Date,
): WeekRoute | null => {
  const base = startOfDay(today);
  const stopCols = week
    .map((day, col) => ({ day, col }))
    .filter(
      ({ day }) =>
        day.inMonth && day.date >= base && (paymentsByDay.get(dayKey(day.date))?.length ?? 0) > 0,
    )
    .map(({ col }) => col);
  if (!stopCols.length) return null;
  // 앞뒤 달 칸에는 오늘 링을 그리지 않으므로 보고 있는 달의 칸만 봄
  const todayCol = week.findIndex((d) => d.inMonth && isSameDay(d.date, base));
  const fromToday = todayCol >= 0;
  return {
    startCol: fromToday ? todayCol : stopCols[0],
    endCol: stopCols[stopCols.length - 1],
    fromToday,
    stopCols,
  };
};
