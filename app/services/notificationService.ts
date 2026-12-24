/**
 * 결제 예정 알림 서비스
 * - expo-notifications를 사용한 로컬 알림 관리
 * - 구독 결제일 기반 알림 스케줄링
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { STORAGE_KEYS } from "../constants/storageKeys";
import { getNextPaymentDate as computeNextPaymentDate, daysBetween } from "../domain/billing";
import { needsReminderRefresh, paymentReminderText } from "../domain/paymentReminder";
import { defaultLocale, type SupportedLocale, supportedLocales, translations } from "../locales";
import type { Subscription } from "../types/Subscription";
import { getSubscriptions } from "./subscriptionService";

// 알림 설정 저장 키
const NOTIFICATION_SETTINGS_KEY = STORAGE_KEYS.NOTIFICATION_SETTINGS;
const SCHEDULED_NOTIFICATIONS_KEY = STORAGE_KEYS.SCHEDULED_NOTIFICATIONS;

// 알림 기본 설정
const DEFAULT_NOTIFICATION_DAYS_BEFORE = 1; // 결제일 1일 전 알림
const DEFAULT_NOTIFICATION_HOUR = 9; // 오전 9시에 알림

interface NotificationSettings {
  enabled: boolean;
  daysBefore: number;
  hour: number;
}

interface ScheduledNotification {
  subscriptionId: string;
  notificationId: string;
  scheduledDate: string;
  /** 문구를 만든 언어. 문구가 한국어로 고정돼 있던 예전 버전의 기록에는 없음 */
  locale?: SupportedLocale;
}

/**
 * 알림 핸들러 설정
 * - shouldShowBanner: 배너 형태로 알림 표시
 * - shouldShowList: 알림 센터 목록에 표시
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/** 알림 문구에 쓸 앱 언어. LocalizationProvider가 저장한 값을 읽음 */
const getReminderLocale = async (): Promise<SupportedLocale> => {
  const saved = await AsyncStorage.getItem(STORAGE_KEYS.LOCALE_PREFERENCE);
  return supportedLocales.find((locale) => locale === saved) ?? defaultLocale;
};

/** Android 알림 채널을 만들거나, 이미 있으면 이름을 앱 언어로 바꿈 (시스템 알림 설정에 보이는 이름) */
const syncReminderChannel = async (): Promise<void> => {
  if (Platform.OS !== "android") return;
  const locale = await getReminderLocale();
  await Notifications.setNotificationChannelAsync("payment-reminder", {
    name: translations[locale].upcomingPayments.notificationToggle,
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#007AFF",
  });
};

/**
 * 알림 권한 요청
 */
export const requestNotificationPermission = async (): Promise<boolean> => {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("[Notification] 알림 권한이 거부되었습니다");
      return false;
    }

    await syncReminderChannel();

    return true;
  } catch (error) {
    console.error("[Notification] 권한 요청 오류:", error);
    return false;
  }
};

/**
 * 알림 권한이 지금 허용돼 있는지 (권한 창을 띄우지 않고 확인만)
 * - 설정 앱에서 권한을 끄고 돌아온 경우를 알아채는 데 씀
 */
export const hasNotificationPermission = async (): Promise<boolean> => {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === "granted";
  } catch (error) {
    console.error("[Notification] 권한 확인 오류:", error);
    return false;
  }
};

/**
 * 알림 설정 저장
 */
export const saveNotificationSettings = async (settings: NotificationSettings): Promise<void> => {
  try {
    await AsyncStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error("[Notification] 설정 저장 오류:", error);
  }
};

/**
 * 알림 설정 불러오기
 */
export const getNotificationSettings = async (): Promise<NotificationSettings> => {
  try {
    const data = await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("[Notification] 설정 불러오기 오류:", error);
  }

  // 기본 설정 반환 (처음 앱 진입 시 알림 비활성화)
  return {
    enabled: false,
    daysBefore: DEFAULT_NOTIFICATION_DAYS_BEFORE,
    hour: DEFAULT_NOTIFICATION_HOUR,
  };
};

/**
 * 다음 결제일 계산 (오늘이 결제일이면 오늘)
 * 계산 규칙은 domain/billing.ts 참고
 */
export const getNextPaymentDate = (subscription: Subscription): Date | null =>
  computeNextPaymentDate(subscription);

/**
 * 구독에 대한 알림 스케줄링
 */
export const schedulePaymentNotification = async (
  subscription: Subscription,
): Promise<string | null> => {
  try {
    const settings = await getNotificationSettings();
    if (!settings.enabled) return null;

    const nextPaymentDate = getNextPaymentDate(subscription);
    if (!nextPaymentDate) return null;

    // 알림 날짜 계산 (결제일 N일 전)
    const notificationDate = new Date(nextPaymentDate);
    notificationDate.setDate(notificationDate.getDate() - settings.daysBefore);
    notificationDate.setHours(settings.hour, 0, 0, 0);

    // 이미 지난 날짜면 스킵
    if (notificationDate <= new Date()) {
      return null;
    }

    const locale = await getReminderLocale();
    const { title, body } = paymentReminderText(
      subscription,
      daysBetween(notificationDate, nextPaymentDate),
      locale,
    );

    // 알림 스케줄링
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { subscriptionId: subscription.id },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: notificationDate,
        channelId: Platform.OS === "android" ? "payment-reminder" : undefined,
      },
    });

    // 스케줄된 알림 정보 저장
    await saveScheduledNotification({
      subscriptionId: subscription.id,
      notificationId,
      scheduledDate: notificationDate.toISOString(),
      locale,
    });

    if (__DEV__) {
      console.log(
        `[Notification] 알림 스케줄됨: ${subscription.serviceName} - ${notificationDate.toLocaleString()}`,
      );
    }

    return notificationId;
  } catch (error) {
    console.error("[Notification] 알림 스케줄링 오류:", error);
    return null;
  }
};

/**
 * 구독의 기존 알림 취소
 */
export const cancelPaymentNotification = async (subscriptionId: string): Promise<void> => {
  try {
    const scheduled = await getScheduledNotifications();
    const notification = scheduled.find((n) => n.subscriptionId === subscriptionId);

    if (notification) {
      await Notifications.cancelScheduledNotificationAsync(notification.notificationId);
      await removeScheduledNotification(subscriptionId);
    }
  } catch (error) {
    console.error("[Notification] 알림 취소 오류:", error);
  }
};

// 전체 다시 예약은 한 번에 하나씩. 언어를 연달아 바꾸면 "모두 취소 → 예약"이 겹쳐 같은 알림이 두 번 예약됨
let rescheduling: Promise<void> = Promise.resolve();
const enqueueReschedule = (task: () => Promise<void>): Promise<void> => {
  rescheduling = rescheduling.then(task);
  return rescheduling;
};

/**
 * 모든 구독에 대한 알림 재스케줄링
 */
export const rescheduleAllNotifications = (subscriptions: Subscription[]): Promise<void> =>
  enqueueReschedule(() => rescheduleAll(subscriptions));

/**
 * 예약된 알림과 Android 채널 이름을 지금 앱 언어로 맞춤 (앱을 켤 때, 언어를 바꿀 때)
 * - 알림이 꺼져 있거나 OS 권한이 없으면 아무것도 하지 않음 (권한이 없을 때 취소하면 다시 예약하지 못함)
 * - 이미 모두 지금 언어로 예약돼 있으면 그대로 둠
 */
export const syncReminderLanguage = (): Promise<void> =>
  enqueueReschedule(async () => {
    try {
      const settings = await getNotificationSettings();
      if (!settings.enabled || !(await hasNotificationPermission())) return;
      await syncReminderChannel();

      const locale = await getReminderLocale();
      if (!needsReminderRefresh(await getScheduledNotifications(), locale)) return;
      // 목록을 읽지 못하면 빈 목록이 오므로, 비어 있으면 기존 알림을 지우지 않음
      const { data: subscriptions } = await getSubscriptions();
      if (subscriptions?.length) await rescheduleAll(subscriptions);
    } catch (error) {
      console.error("[Notification] 알림 언어 맞추기 오류:", error);
    }
  });

const rescheduleAll = async (subscriptions: Subscription[]): Promise<void> => {
  try {
    // 기존 알림 모두 취소
    await Notifications.cancelAllScheduledNotificationsAsync();
    await AsyncStorage.removeItem(SCHEDULED_NOTIFICATIONS_KEY);

    // 각 구독에 대해 알림 스케줄링
    for (const subscription of subscriptions) {
      await schedulePaymentNotification(subscription);
    }

    if (__DEV__) {
      console.log(`[Notification] ${subscriptions.length}개 구독에 대한 알림 재스케줄링 완료`);
    }
  } catch (error) {
    console.error("[Notification] 알림 재스케줄링 오류:", error);
  }
};

/**
 * 스케줄된 알림 정보 저장
 */
const saveScheduledNotification = async (notification: ScheduledNotification): Promise<void> => {
  try {
    const scheduled = await getScheduledNotifications();
    const filtered = scheduled.filter((n) => n.subscriptionId !== notification.subscriptionId);
    filtered.push(notification);
    await AsyncStorage.setItem(SCHEDULED_NOTIFICATIONS_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error("[Notification] 스케줄 정보 저장 오류:", error);
  }
};

/**
 * 스케줄된 알림 정보 불러오기
 */
const getScheduledNotifications = async (): Promise<ScheduledNotification[]> => {
  try {
    const data = await AsyncStorage.getItem(SCHEDULED_NOTIFICATIONS_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("[Notification] 스케줄 정보 불러오기 오류:", error);
  }
  return [];
};

/**
 * 스케줄된 알림 정보 삭제
 */
const removeScheduledNotification = async (subscriptionId: string): Promise<void> => {
  try {
    const scheduled = await getScheduledNotifications();
    const filtered = scheduled.filter((n) => n.subscriptionId !== subscriptionId);
    await AsyncStorage.setItem(SCHEDULED_NOTIFICATIONS_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error("[Notification] 스케줄 정보 삭제 오류:", error);
  }
};
