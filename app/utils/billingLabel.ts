// 결제 주기 문구: "매월 21일" / "매년 12월 5일" / "매주 수요일" (홈 목록·결제 예정 정류장 카드 공용)

import { normalizeBillingCycle, resolveWeekday } from "../domain/billing";
import type { Subscription } from "../types/Subscription";

type T = (key: string, params?: Record<string, string>) => string;

export const billingWhenLabel = (sub: Subscription, t: T): string => {
  const cycle = normalizeBillingCycle(sub.billingCycle);
  if (cycle === "weekly") {
    const weekday = resolveWeekday(sub);
    return weekday != null
      ? t("home.list.weekly", { weekday: t("home.list.weekdays").split(",")[weekday] })
      : t("addSubscription.cycles.weekly");
  }
  if (!sub.paymentDate) return t(`addSubscription.cycles.${cycle}`);
  const created = new Date(sub.createdAt);
  return cycle === "yearly" && !Number.isNaN(created.getTime())
    ? t("home.list.yearly", {
        month: String(created.getMonth() + 1),
        day: String(sub.paymentDate),
      })
    : t("home.list.monthly", { day: String(sub.paymentDate) });
};
