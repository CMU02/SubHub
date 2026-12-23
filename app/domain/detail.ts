// 구독 상세의 큰 블록과 1년 카드 (DESIGN.md "Detail Block"). 화면과 무관한 순수 함수
import type { ExchangeRates } from "../types/Currency";
import type { Subscription } from "../types/Subscription";
import { buildAnalyticsModel } from "./analytics";
import {
  daysBetween,
  getNextPaymentDate,
  getPreviousPaymentDate,
  normalizeBillingCycle,
  toMonthlyAmount,
} from "./billing";
import { convertMoney, type DisplayCurrency, roundMoney } from "./money";

export interface DetailPayment {
  date: Date;
  daysUntil: number;
  /** 지난 결제에서 다음 결제까지 온 정도 (0~1). 결제일에는 1 */
  progress: number;
  /** date 다음의 결제일 (오늘 결제일 때 알려 줌) */
  following: Date | null;
}

export interface DetailModel {
  /** 결제일을 모르면 null */
  payment: DetailPayment | null;
  /** 표시 통화로 바꾼 한 번 결제 금액. 같은 통화이거나 환율이 없으면 null */
  converted: number | null;
  /** 1년 금액. 연간 구독은 결제 금액과 같아지므로 한 달 금액 */
  equivalent: { period: "year" | "month"; amount: number; currency: string };
  /** 전체 구독료에서 차지하는 비율 (%, 분석 화면과 같은 값). 비교할 구독이 없으면 null */
  share: number | null;
}

export interface DetailOptions {
  today: Date;
  rates: ExchangeRates;
  display: DisplayCurrency;
}

const buildPayment = (sub: Subscription, today: Date): DetailPayment | null => {
  const date = getNextPaymentDate(sub, today);
  if (!date) return null;
  const daysUntil = daysBetween(today, date);
  const previous = getPreviousPaymentDate(sub, date);
  const length = previous ? daysBetween(previous, date) : 0;
  const dayAfter = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return {
    date,
    daysUntil,
    progress: length > 0 ? Math.min(1, Math.max(0, 1 - daysUntil / length)) : 0,
    following: getNextPaymentDate(sub, dayAfter),
  };
};

/** subscriptions에 이 구독이 없거나 예전 값이어도 지금 값(sub)으로 계산 */
export const buildDetailModel = (
  sub: Subscription,
  subscriptions: readonly Subscription[],
  { today, rates, display }: DetailOptions,
): DetailModel => {
  const own = (sub.currency || "KRW").toUpperCase();
  const inDisplay = convertMoney(sub.price, own, display, rates);
  const currency = inDisplay == null ? own : display;
  const monthly = toMonthlyAmount(inDisplay ?? sub.price, sub.billingCycle);
  const period = normalizeBillingCycle(sub.billingCycle) === "yearly" ? "month" : "year";

  const all = [...subscriptions.filter((s) => s.id !== sub.id), sub];
  const { items } = buildAnalyticsModel(all, { rates, display }).bySubscription;
  const counted = items.filter((item) => item.monthly > 0);

  return {
    payment: buildPayment(sub, today),
    converted: own === display ? null : inDisplay,
    equivalent: {
      period,
      amount: roundMoney(period === "year" ? monthly * 12 : monthly, currency),
      currency,
    },
    share: counted.length > 1 ? (counted.find((item) => item.key === sub.id)?.share ?? null) : null,
  };
};
