// 홈 화면 데이터 모델: 이번 달 합계, 앞으로 30일의 결제, 결제일 순 목록. 화면과 무관한 순수 함수

import type { ExchangeRates } from "../types/Currency";
import type { Subscription } from "../types/Subscription";
import {
  daysBetween,
  getNextPaymentDate,
  getPaymentDatesInRange,
  normalizeBillingCycle,
  startOfDay,
  toMonthlyAmount,
} from "./billing";
import { convertMoney, DEFAULT_DISPLAY_CURRENCY, type DisplayCurrency, roundMoney } from "./money";
import { unseenPriceChangeIds } from "./priceChange";
import { ROUTE_WINDOW_DAYS, type RoutePayment } from "./route";

/** 결제 한 번 (주간 결제는 30일 안에 여러 번 나옴). 홈 블록은 homeBlocks.ts가 날짜별로 묶음 */
export interface HomePayment extends RoutePayment {
  subscriptionId: string;
  /** 원래 통화의 결제 금액 */
  price: number;
  currency: string;
  /** 구독 아이콘 id */
  icon?: string;
}

export interface HomeRow {
  subscription: Subscription;
  /** 표시 통화로 환산한 월 금액 (정렬·합계용). 환율이 없으면 null */
  monthly: number | null;
  /** 원래 통화가 표시 통화와 다르면 결제 금액의 표시 통화 환산. 같거나 환산할 수 없으면 null */
  converted: number | null;
  /** 오늘 이후 가장 가까운 결제일과 남은 일수. 결제일을 알 수 없으면 null */
  nextDate: Date | null;
  daysUntil: number | null;
  changed: boolean;
}

export interface HomeModel {
  count: number;
  /** 합계를 보여 주는 통화 */
  display: DisplayCurrency;
  /** 표시 통화로 환산한 월 합계 (표시 통화 자릿수로 반올림) */
  monthly: number;
  /**
   * 합계에 매월이 아닌 주기(연간·주간)가 들어가 월 합계가 "월 환산" 금액인지.
   * true면 홈이 합계 위에 "월 환산"을 붙여 이번 달 실제 청구액으로 읽히지 않게 함
   */
  monthlyEquivalent: boolean;
  yearly: number;
  /** 가장 가까운 결제까지 남은 일수. 결제일을 알 수 없으면 null */
  nextDays: number | null;
  /** 오늘 결제 합계 (표시 통화). 오늘 결제가 없으면 0 */
  todayTotal: number;
  /** 합계에 들어간 표시 통화 외 통화 (FX 안내용) */
  foreignCurrencies: string[];
  /** 환율이 없어 합계에서 뺀 통화 */
  excludedCurrencies: string[];
  /** 결제일 순. 같은 날은 월 금액이 큰 순, 결제일을 모르는 구독은 맨 뒤 */
  rows: HomeRow[];
  /** 오늘부터 30일 안의 결제 */
  payments: HomePayment[];
}

export interface BuildHomeOptions {
  today: Date;
  rates: ExchangeRates;
  /** 합계를 보여 줄 통화. 생략하면 원화 */
  display?: DisplayCurrency;
  /**
   * 요금이 바뀐 뒤 아직 확인하지 않은 구독 id.
   * 생략하면 저장된 요금 변경 기록(previousPrice·priceChangeSeen)으로 정함 (개발 샘플은 직접 넘김)
   */
  changedIds?: ReadonlySet<string>;
  /** 방금 추가한 구독 id. 그 구독의 가장 가까운 결제 한 번만 "방금 추가"로 표시 */
  newIds?: ReadonlySet<string>;
}

const FALLBACK_COLOR = "#8E8E93";

/**
 * 매월이 아닌 주기(연간·주간)가 하나라도 있는지. 알 수 없는 주기는 매월로 합산하므로 세지 않음
 * (billing.ts normalizeBillingCycle과 같은 기준)
 */
export const hasNonMonthlyCycle = (
  subscriptions: readonly Pick<Subscription, "billingCycle">[],
): boolean => subscriptions.some((sub) => normalizeBillingCycle(sub.billingCycle) !== "monthly");

const validPrice = (sub: Subscription): boolean =>
  typeof sub.price === "number" && Number.isFinite(sub.price) && sub.price >= 0;

export const buildHomeModel = (
  subscriptions: readonly Subscription[],
  { today, rates, display = DEFAULT_DISPLAY_CURRENCY, changedIds, newIds }: BuildHomeOptions,
): HomeModel => {
  const base = startOfDay(today);
  const windowEnd = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + ROUTE_WINDOW_DAYS - 1,
  );
  const subs = subscriptions.filter(validPrice);
  const changed = changedIds ?? unseenPriceChangeIds(subs);

  const currencyOf = (sub: Subscription) => (sub.currency || "KRW").toUpperCase();
  const rows: HomeRow[] = subs
    .map((sub) => {
      const payment = convertMoney(sub.price, currencyOf(sub), display, rates);
      const nextDate = getNextPaymentDate(sub, base);
      return {
        subscription: sub,
        monthly: payment == null ? null : toMonthlyAmount(payment, sub.billingCycle),
        converted: currencyOf(sub) === display ? null : payment,
        nextDate,
        daysUntil: nextDate ? daysBetween(base, nextDate) : null,
        changed: changed.has(sub.id),
      };
    })
    .sort(
      (a, b) =>
        (a.daysUntil ?? Number.POSITIVE_INFINITY) - (b.daysUntil ?? Number.POSITIVE_INFINITY) ||
        (b.monthly ?? -1) - (a.monthly ?? -1),
    );

  const payments: HomePayment[] = subs.flatMap((sub) => {
    const amount = convertMoney(sub.price, currencyOf(sub), display, rates);
    const isNew = newIds?.has(sub.id) ?? false;
    // 결제 날짜는 빠른 순이므로 첫 번째가 가장 가까운 결제 (주간 결제도 한 번만 표시)
    return getPaymentDatesInRange(sub, base, windowEnd).map((date, index) => ({
      id: `${sub.id}@${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`,
      subscriptionId: sub.id,
      name: sub.serviceName,
      amount,
      price: sub.price,
      currency: sub.currency || "KRW",
      color: sub.color || FALLBACK_COLOR,
      icon: sub.icon,
      daysUntil: daysBetween(base, date),
      changed: changed.has(sub.id),
      ...(isNew && index === 0 ? { isNew: true } : null),
    }));
  });

  // 표시 금액과 맞도록 월 합계를 표시 통화 자릿수(원·엔 1, 달러 0.01)로 반올림한 뒤 연간은 그 12배
  const monthly = roundMoney(
    rows.reduce((sum, r) => sum + (r.monthly ?? 0), 0),
    display,
  );
  const currencies = [...new Set(subs.map(currencyOf))].filter((c) => c !== display);
  const days = rows.map((r) => r.daysUntil).filter((d): d is number => d != null);

  return {
    count: subs.length,
    display,
    monthly,
    // 합계에 실제로 들어간 구독만 봄 (잘못된 금액·환율 없는 통화는 합계에서 빠지므로 제외)
    monthlyEquivalent: hasNonMonthlyCycle(
      rows.filter((r) => r.monthly != null).map((r) => r.subscription),
    ),
    yearly: roundMoney(monthly * 12, display),
    nextDays: days.length ? Math.min(...days) : null,
    todayTotal: roundMoney(
      payments.filter((p) => p.daysUntil === 0).reduce((s, p) => s + (p.amount ?? 0), 0),
      display,
    ),
    foreignCurrencies: currencies.filter((c) => convertMoney(1, c, display, rates) != null),
    excludedCurrencies: currencies.filter((c) => convertMoney(1, c, display, rates) == null),
    rows,
    payments,
  };
};
