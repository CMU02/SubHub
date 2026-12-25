// 결제 알림 예약 계획 (순수 함수): 어떤 결제의 알림을 언제로 예약할지. 실제 예약은 services/notificationService.ts
// - 앱을 열지 않아도 알림이 이어지도록 앞으로 여러 번을 미리 예약하고, 앱을 켤 때 다시 채움
// - iOS는 앱마다 예약 알림을 64개까지만 받으므로 모든 구독을 합쳐 가까운 순으로 60개까지 (Android도 같게)
import type { SupportedLocale } from "../locales";
import type { Subscription } from "../types/Subscription";
import { daysBetween, getNextPaymentDate, getPaymentDatesInRange } from "./billing";

export const MAX_REMINDERS = 60;
const HORIZON_MONTHS = 6;

export interface PlannedReminder {
  subscription: Subscription;
  notifyAt: Date;
  /** 알림이 뜨는 날부터 결제일까지 남은 날 (문구에 씀) */
  daysUntil: number;
}

/** 결제일 daysBefore일 전 hour시의 알림 중 아직 지나지 않은 것을 가까운 순으로 */
export const planReminders = (
  subscriptions: readonly Subscription[],
  { daysBefore, hour }: { daysBefore: number; hour: number },
  now: Date,
): PlannedReminder[] => {
  const horizon = new Date(now.getFullYear(), now.getMonth() + HORIZON_MONTHS, now.getDate());
  const afterHorizon = new Date(horizon.getFullYear(), horizon.getMonth(), horizon.getDate() + 1);

  const remindersOf = (subscription: Subscription): PlannedReminder[] => {
    const within = getPaymentDatesInRange(subscription, now, horizon);
    const beyond = getNextPaymentDate(subscription, afterHorizon);
    const toReminder = (payment: Date): PlannedReminder => {
      const notifyAt = new Date(
        payment.getFullYear(),
        payment.getMonth(),
        payment.getDate() - daysBefore,
        hour,
      );
      return { subscription, notifyAt, daysUntil: daysBetween(notifyAt, payment) };
    };
    const upcoming = within.map(toReminder).filter(({ notifyAt }) => notifyAt > now);
    // 6개월 안에 알림이 없으면(매년 결제) 그다음 한 번은 멀어도 예약
    return upcoming.length > 0 || !beyond ? upcoming : [toReminder(beyond)];
  };

  return subscriptions
    .flatMap(remindersOf)
    .sort((a, b) => a.notifyAt.getTime() - b.notifyAt.getTime())
    .slice(0, MAX_REMINDERS);
};

/** 마지막으로 예약을 채운 날과 언어. shouldRefillReminders가 저장된 값과 비교함 */
export const reminderSyncStamp = (now: Date, locale: SupportedLocale): string =>
  `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()} ${locale}`;

/**
 * 예약을 다시 채워야 하는지. 오늘 지금 언어로 채웠으면(savedStamp === stamp) 그대로 둠
 * - force: 구독이나 알림 설정이 바뀜
 * - osMayDropReminders: 앱을 강제 종료하면 OS가 예약을 지우는 기기(Android). 지워졌는지 앱에서 알 수 없지만
 *   강제 종료 뒤에는 반드시 앱이 새로 켜지므로, 새로 켠 뒤 한 번(filledSinceLaunch가 false)은 다시 채움
 */
export const shouldRefillReminders = ({
  force,
  savedStamp,
  stamp,
  osMayDropReminders,
  filledSinceLaunch,
}: {
  force: boolean;
  savedStamp: string | null;
  stamp: string;
  osMayDropReminders: boolean;
  filledSinceLaunch: boolean;
}): boolean => force || savedStamp !== stamp || (osMayDropReminders && !filledSinceLaunch);
