/**
 * 결제 예정 알림 서비스
 * - expo-notifications를 사용한 로컬 알림 관리
 * - 구독 결제일 기반 알림 스케줄링
 */
import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { Subscription } from "../types/Subscription";
import { STORAGE_KEYS } from "../constants/storageKeys";
import {
  daysBetween,
  getNextPaymentDate as computeNextPaymentDate,
} from "../domain/billing";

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

/**
 * 테스트 알림 즉시 발송 (개발용)
 */
export const sendTestNotification = async (): Promise<boolean> => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "💳 테스트 알림",
        body: "결제 예정 알림이 정상적으로 작동합니다!",
        sound: true,
      },
      trigger: null, // 즉시 발송
    });
    return true;
  } catch (error) {
    console.error("[Notification] 테스트 알림 발송 오류:", error);
    return false;
  }
};

/**
 * 알림 권한 요청
 */
export const requestNotificationPermission = async (): Promise<boolean> => {
  try {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("[Notification] 알림 권한이 거부되었습니다");
      return false;
    }

    // Android 채널 설정
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("payment-reminder", {
        name: "결제 알림",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#007AFF",
      });
    }

    return true;
  } catch (error) {
    console.error("[Notification] 권한 요청 오류:", error);
    return false;
  }
};

/**
 * 알림 설정 저장
 */
export const saveNotificationSettings = async (
  settings: NotificationSettings,
): Promise<void> => {
  try {
    await AsyncStorage.setItem(
      NOTIFICATION_SETTINGS_KEY,
      JSON.stringify(settings),
    );
  } catch (error) {
    console.error("[Notification] 설정 저장 오류:", error);
  }
};

/**
 * 알림 설정 불러오기
 */
export const getNotificationSettings =
  async (): Promise<NotificationSettings> => {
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

    // 알림 스케줄링
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "💳 결제 예정 알림",
        body: `${subscription.serviceName} 결제일이 ${settings.daysBefore}일 후입니다. (${subscription.price.toLocaleString()} ${subscription.currency})`,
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
export const cancelPaymentNotification = async (
  subscriptionId: string,
): Promise<void> => {
  try {
    const scheduled = await getScheduledNotifications();
    const notification = scheduled.find(
      (n) => n.subscriptionId === subscriptionId,
    );

    if (notification) {
      await Notifications.cancelScheduledNotificationAsync(
        notification.notificationId,
      );
      await removeScheduledNotification(subscriptionId);
    }
  } catch (error) {
    console.error("[Notification] 알림 취소 오류:", error);
  }
};

/**
 * 모든 구독에 대한 알림 재스케줄링
 */
export const rescheduleAllNotifications = async (
  subscriptions: Subscription[],
): Promise<void> => {
  try {
    // 기존 알림 모두 취소
    await Notifications.cancelAllScheduledNotificationsAsync();
    await AsyncStorage.removeItem(SCHEDULED_NOTIFICATIONS_KEY);

    // 각 구독에 대해 알림 스케줄링
    for (const subscription of subscriptions) {
      await schedulePaymentNotification(subscription);
    }

    if (__DEV__) {
      console.log(
        `[Notification] ${subscriptions.length}개 구독에 대한 알림 재스케줄링 완료`,
      );
    }
  } catch (error) {
    console.error("[Notification] 알림 재스케줄링 오류:", error);
  }
};

/**
 * 스케줄된 알림 정보 저장
 */
const saveScheduledNotification = async (
  notification: ScheduledNotification,
): Promise<void> => {
  try {
    const scheduled = await getScheduledNotifications();
    const filtered = scheduled.filter(
      (n) => n.subscriptionId !== notification.subscriptionId,
    );
    filtered.push(notification);
    await AsyncStorage.setItem(
      SCHEDULED_NOTIFICATIONS_KEY,
      JSON.stringify(filtered),
    );
  } catch (error) {
    console.error("[Notification] 스케줄 정보 저장 오류:", error);
  }
};

/**
 * 스케줄된 알림 정보 불러오기
 */
const getScheduledNotifications = async (): Promise<
  ScheduledNotification[]
> => {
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
const removeScheduledNotification = async (
  subscriptionId: string,
): Promise<void> => {
  try {
    const scheduled = await getScheduledNotifications();
    const filtered = scheduled.filter(
      (n) => n.subscriptionId !== subscriptionId,
    );
    await AsyncStorage.setItem(
      SCHEDULED_NOTIFICATIONS_KEY,
      JSON.stringify(filtered),
    );
  } catch (error) {
    console.error("[Notification] 스케줄 정보 삭제 오류:", error);
  }
};

/**
 * 결제 예정 구독 목록 가져오기 (N일 이내)
 */
export const getUpcomingPayments = (
  subscriptions: Subscription[],
  daysAhead: number = 7,
): Array<{
  subscription: Subscription;
  nextPaymentDate: Date;
  daysUntil: number;
}> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcoming = subscriptions
    .map((subscription) => {
      const nextPaymentDate = getNextPaymentDate(subscription);
      if (!nextPaymentDate) return null;

      const daysUntil = daysBetween(today, nextPaymentDate);

      if (daysUntil <= daysAhead && daysUntil >= 0) {
        return { subscription, nextPaymentDate, daysUntil };
      }
      return null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.daysUntil - b.daysUntil);

  return upcoming;
};
