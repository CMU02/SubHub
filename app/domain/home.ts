// 홈 화면 데이터 모델: 이번 달 합계, 노선도 정류장, 금액 순 목록. 화면과 무관한 순수 함수
import type { Subscription } from "../types/Subscription";
import type { ExchangeRates } from "../types/Currency";
import {
  daysBetween,
  getDaysUntilPayment,
  getPaymentDatesInRange,
  startOfDay,
  toMonthlyAmount,
} from "./billing";
import { ROUTE_WINDOW_DAYS, type RoutePayment } from "./route";
import { toKrw } from "./money";
import { unseenPriceChangeIds } from "./priceChange";

/** 노선도 정류장 하나 = 결제 한 번 (주간 결제는 30일 안에 여러 번 나옴) */
export interface HomePayment extends RoutePayment {
  subscriptionId: string;
  /** 원래 통화의 결제 금액 */
  price: number;
  currency: string;
}

export interface HomeRow {
  subscription: Subscription;
  /** 월 환산 원화 (정렬·합계용) */
  monthlyKrw: number;
  /** 원화가 아니면 결제 금액의 원화 환산, 원화면 null */
  convertedKrw: number | null;
  changed: boolean;
}

export interface HomeModel {
  count: number;
  /** 월 환산 합계 (원) */
  monthlyKrw: number;
  yearlyKrw: number;
  /** 가장 가까운 결제까지 남은 일수. 결제일을 알 수 없으면 null */
  nextDays: number | null;
  /** 오늘 결제 합계 (원). 오늘 결제가 없으면 0 */
  todayKrw: number;
  /** 합계에 들어간 원화 외 통화 (FX 안내용) */
  foreignCurrencies: string[];
  /** 금액 순 (월 환산 원화 내림차순) */
  rows: HomeRow[];
  /** 오늘부터 30일 안의 결제 */
  payments: HomePayment[];
}

export interface BuildHomeOptions {
  today: Date;
  rates: ExchangeRates;
  /**
   * 요금이 바뀐 뒤 아직 확인하지 않은 구독 id.
   * 생략하면 저장된 요금 변경 기록(previousPrice·priceChangeSeen)으로 정함 (개발 샘플은 직접 넘김)
   */
  changedIds?: ReadonlySet<string>;
  /** 방금 추가한 구독 id. 그 구독의 가장 가까운 결제 한 번만 "새 정류장"으로 표시 */
  newIds?: ReadonlySet<string>;
}

const FALLBACK_COLOR = "#8E8E93";

const validPrice = (sub: Subscription): boolean =>
  typeof sub.price === "number" && Number.isFinite(sub.price) && sub.price >= 0;

export const buildHomeModel = (
  subscriptions: readonly Subscription[],
  { today, rates, changedIds, newIds }: BuildHomeOptions,
): HomeModel => {
  const base = startOfDay(today);
  const windowEnd = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + ROUTE_WINDOW_DAYS - 1,
  );
  const subs = subscriptions.filter(validPrice);
  const changed = changedIds ?? unseenPriceChangeIds(subs);

  const rows: HomeRow[] = subs
    .map((sub) => {
      const paymentKrw = toKrw(sub.price, sub.currency || "KRW", rates);
      return {
        subscription: sub,
        monthlyKrw: toMonthlyAmount(paymentKrw, sub.billingCycle),
        convertedKrw: (sub.currency || "KRW").toUpperCase() === "KRW" ? null : paymentKrw,
        changed: changed.has(sub.id),
      };
    })
    .sort((a, b) => b.monthlyKrw - a.monthlyKrw);

  const payments: HomePayment[] = subs.flatMap((sub) => {
    const amountKrw = toKrw(sub.price, sub.currency || "KRW", rates);
    const isNew = newIds?.has(sub.id) ?? false;
    // 결제 날짜는 빠른 순이므로 첫 번째가 가장 가까운 결제 (주간 결제도 정류장 하나만 새 정류장)
    return getPaymentDatesInRange(sub, base, windowEnd).map((date, index) => ({
      id: `${sub.id}@${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`,
      subscriptionId: sub.id,
      name: sub.serviceName,
      amountKrw,
      price: sub.price,
      currency: sub.currency || "KRW",
      color: sub.color || FALLBACK_COLOR,
      daysUntil: daysBetween(base, date),
      changed: changed.has(sub.id),
      ...(isNew && index === 0 ? { isNew: true } : null),
    }));
  });

  // 표시 금액과 맞도록 월 합계를 원 단위로 반올림한 뒤 연간은 그 12배
  const monthlyKrw = Math.round(rows.reduce((sum, r) => sum + r.monthlyKrw, 0));
  const days = subs
    .map((sub) => getDaysUntilPayment(sub, base))
    .filter((d): d is number => d != null);

  return {
    count: subs.length,
    monthlyKrw,
    yearlyKrw: monthlyKrw * 12,
    nextDays: days.length ? Math.min(...days) : null,
    todayKrw: payments.filter((p) => p.daysUntil === 0).reduce((s, p) => s + p.amountKrw, 0),
    foreignCurrencies: [
      ...new Set(subs.map((s) => (s.currency || "KRW").toUpperCase()).filter((c) => c !== "KRW")),
    ],
    rows,
    payments,
  };
};
