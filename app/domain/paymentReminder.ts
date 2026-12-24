// 결제 알림 문구 만들기 (순수 함수). 예약·취소는 services/notificationService.ts
import { type SupportedLocale, translations } from "../locales";
import type { Subscription } from "../types/Subscription";
import { formatMoney } from "./money";

export interface ReminderText {
  title: string;
  body: string;
}

/** {{이름}} 자리를 한 번에 채움. 서비스 이름에 "$&"나 "{{amount}}"가 있어도 글자 그대로 들어감 */
const fill = (template: string, values: Record<string, string>): string =>
  template.replace(/{{(\w+)}}/g, (placeholder, key: string) => values[key] ?? placeholder);

/** 알림이 뜨는 날부터 결제일까지 daysUntil일 남았을 때의 제목과 본문 (0 = 오늘, 1 = 내일) */
export const paymentReminderText = (
  subscription: Pick<Subscription, "serviceName" | "price" | "currency">,
  daysUntil: number,
  locale: SupportedLocale,
): ReminderText => {
  const copy = translations[locale].reminder;
  const [title, body] =
    daysUntil === 0
      ? [copy.titleToday, copy.bodyToday]
      : daysUntil === 1
        ? [copy.titleTomorrow, copy.bodyTomorrow]
        : [copy.titleInDays, copy.bodyInDays];
  const values = {
    name: subscription.serviceName,
    amount: formatMoney(subscription.price, subscription.currency),
    days: String(daysUntil),
  };
  return { title: fill(title, values), body: fill(body, values) };
};
