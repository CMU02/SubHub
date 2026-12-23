// 결제 주기·다음 결제일·월 환산 금액 계산 (UI와 무관한 순수 함수)
import type { Subscription } from "../types/Subscription";

export const BILLING_CYCLES = ["monthly", "yearly", "weekly"] as const;
export type SubscriptionBillingCycle = (typeof BILLING_CYCLES)[number];

/** 0=일요일 … 6=토요일 (Date.getDay()와 같은 값) */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** 1년 52주 ÷ 12개월. 주간 결제를 월 금액으로 환산할 때 사용 */
export const WEEKS_PER_MONTH = 52 / 12;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

type BillingFields = Pick<
  Subscription,
  "billingCycle" | "paymentDate" | "paymentWeekday" | "createdAt"
>;

/** 저장된 문자열을 결제 주기로 해석. 알 수 없는 값은 매월로 취급 */
export const normalizeBillingCycle = (cycle: string | undefined): SubscriptionBillingCycle => {
  const value = cycle?.toLowerCase();
  return (BILLING_CYCLES as readonly string[]).includes(value ?? "")
    ? (value as SubscriptionBillingCycle)
    : "monthly";
};

/** 시각을 버린 그날 0시 */
export const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** 두 날짜 사이의 달력 일수 (서머타임과 무관하게 반올림) */
export const daysBetween = (from: Date, to: Date): number =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / MS_PER_DAY);

const lastDayOfMonth = (year: number, month: number): number =>
  new Date(year, month + 1, 0).getDate();

/** 결제일이 그 달에 없으면(예: 2월 31일) 그 달 마지막 날로 맞춤 */
const clampedDate = (year: number, month: number, day: number): Date =>
  new Date(year, month, Math.min(day, lastDayOfMonth(year, month)));

/**
 * 주간 결제 요일. 요일 필드가 없는 예전 데이터는 등록한 날의 요일을 씀
 * (예전 폼은 주간 결제에도 1~31일을 받아서 그 값을 요일로 해석할 수 없음)
 */
export const resolveWeekday = (sub: BillingFields): Weekday | null => {
  if (sub.paymentWeekday != null) return sub.paymentWeekday as Weekday;
  const created = new Date(sub.createdAt);
  return Number.isNaN(created.getTime()) ? null : (created.getDay() as Weekday);
};

/**
 * 오늘 이후(오늘 포함) 가장 가까운 결제일.
 * 오늘이 결제일이면 오늘을 돌려줌 → D-0 "오늘 결제"
 */
export const getNextPaymentDate = (sub: BillingFields, today: Date = new Date()): Date | null => {
  const base = startOfDay(today);
  const cycle = normalizeBillingCycle(sub.billingCycle);

  if (cycle === "weekly") {
    const weekday = resolveWeekday(sub);
    if (weekday == null) return null;
    const offset = (weekday - base.getDay() + 7) % 7;
    return new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
  }

  const day = sub.paymentDate;
  if (!day || day < 1 || day > 31) return null;

  if (cycle === "yearly") {
    // 연간 결제의 달은 등록한 달을 씀
    const created = new Date(sub.createdAt);
    if (Number.isNaN(created.getTime())) return null;
    const month = created.getMonth();
    const thisYear = clampedDate(base.getFullYear(), month, day);
    return thisYear >= base ? thisYear : clampedDate(base.getFullYear() + 1, month, day);
  }

  const thisMonth = clampedDate(base.getFullYear(), base.getMonth(), day);
  return thisMonth >= base ? thisMonth : clampedDate(base.getFullYear(), base.getMonth() + 1, day);
};

/** 결제일 date 바로 앞의 결제일. 등록하기 전이어도 주기대로 거슬러 셈 */
export const getPreviousPaymentDate = (sub: BillingFields, date: Date): Date | null => {
  const cycle = normalizeBillingCycle(sub.billingCycle);
  if (cycle === "weekly") {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() - 7);
  }
  if (!sub.paymentDate) return null;
  const [years, months] = cycle === "yearly" ? [1, 0] : [0, 1];
  return clampedDate(date.getFullYear() - years, date.getMonth() - months, sub.paymentDate);
};

/** 다음 결제까지 남은 일수 (D-n의 n). 결제일을 알 수 없으면 null */
export const getDaysUntilPayment = (
  sub: BillingFields,
  today: Date = new Date(),
): number | null => {
  const next = getNextPaymentDate(sub, today);
  return next ? daysBetween(today, next) : null;
};

/** [from, to] 기간(양 끝 포함)에 있는 모든 결제일. 달력·노선도에 사용 */
export const getPaymentDatesInRange = (sub: BillingFields, from: Date, to: Date): Date[] => {
  const end = startOfDay(to);
  const dates: Date[] = [];
  let cursor = getNextPaymentDate(sub, from);
  while (cursor && cursor <= end) {
    dates.push(cursor);
    const nextDay = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
    cursor = getNextPaymentDate(sub, nextDay);
  }
  return dates;
};

/** 결제 금액을 월 금액으로 환산 */
export const toMonthlyAmount = (amount: number, cycle: string | undefined): number => {
  switch (normalizeBillingCycle(cycle)) {
    case "yearly":
      return amount / 12;
    case "weekly":
      return amount * WEEKS_PER_MONTH;
    default:
      return amount;
  }
};
