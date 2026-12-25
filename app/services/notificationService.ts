/**
 * 결제 예정 알림 서비스
 * - expo-notifications를 사용한 로컬 알림 관리
 * - 앞으로의 결제 알림을 미리 예약 (어떤 알림인지는 domain/reminderPlan.ts)
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { STORAGE_KEYS } from "../constants/storageKeys";
import { paymentReminderText } from "../domain/paymentReminder";
import {
  type PlannedReminder,
  planReminders,
  reminderSyncStamp,
  shouldRefillReminders,
} from "../domain/reminderPlan";
import { defaultLocale, type SupportedLocale, supportedLocales, translations } from "../locales";
import { getSubscriptions } from "./subscriptionService";

// 알림 설정 저장 키
const NOTIFICATION_SETTINGS_KEY = STORAGE_KEYS.NOTIFICATION_SETTINGS;
// 마지막으로 예약을 채운 날과 언어 (reminderSyncStamp). 예전 버전은 여기에 알림 id 목록(JSON)을 저장했음
const SCHEDULED_NOTIFICATIONS_KEY = STORAGE_KEYS.SCHEDULED_NOTIFICATIONS;

const REMINDER_CHANNEL_ID = "payment-reminder";

// 알림 기본 설정
const DEFAULT_NOTIFICATION_DAYS_BEFORE = 1; // 결제일 1일 전 알림
const DEFAULT_NOTIFICATION_HOUR = 9; // 오전 9시에 알림

interface NotificationSettings {
  enabled: boolean;
  daysBefore: number;
  hour: number;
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
const syncReminderChannel = async (locale: SupportedLocale): Promise<void> => {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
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

// 예약을 바꾸는 일은 한 번에 하나씩. 겹치면 "모두 취소 → 예약"이 섞여 같은 알림이 두 번 예약됨
let queue: Promise<unknown> = Promise.resolve();
const enqueue = (task: () => Promise<void>): Promise<void> => {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
};

// 이번에 앱을 켠 뒤로 예약을 채운 적이 있는지. 앱이 꺼지면 사라져야 하므로 저장하지 않음
let filledSinceLaunch = false;

/** 기록을 먼저 지워, 다시 예약하다 앱이 꺼져도 다음에 켤 때 처음부터 채우게 함 */
const clearReminders = async (): Promise<void> => {
  await AsyncStorage.removeItem(SCHEDULED_NOTIFICATIONS_KEY);
  await Notifications.cancelAllScheduledNotificationsAsync();
};

/** 예약된 알림을 모두 취소 (모든 데이터 삭제). 실패하면 예외를 그대로 올림 */
export const cancelAllReminders = (): Promise<void> => enqueue(clearReminders);

const scheduleReminder = async (
  { subscription, notifyAt, daysUntil }: PlannedReminder,
  locale: SupportedLocale,
): Promise<void> => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        ...paymentReminderText(subscription, daysUntil, locale),
        data: { subscriptionId: subscription.id },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: notifyAt,
        channelId: Platform.OS === "android" ? REMINDER_CHANNEL_ID : undefined,
      },
    });
  } catch (error) {
    // 하나가 실패해도 나머지는 예약
    console.error("[Notification] 알림 스케줄링 오류:", error);
  }
};

/**
 * 결제 알림을 모두 취소하고 저장된 구독으로 다시 채움. 알림 예약은 모두 이 함수를 거침
 * - 앱을 켤 때·돌아올 때·언어를 바꿀 때: 오늘 이미 지금 언어로 채웠으면 그대로 둠
 * - Android는 앱을 새로 켠 뒤 한 번은 오늘 채웠어도 다시 채움. 강제 종료하면 OS가 예약을 모두 지우는데,
 *   getAllScheduledNotificationsAsync는 OS가 아니라 expo-notifications가 따로 저장한 목록을 돌려줘서
 *   사라진 예약도 남아 있다고 나옴 (개수를 세어서는 알 수 없음)
 * - force: 구독이나 알림 설정이 바뀌었을 때. 바로 다시 채움
 * - 알림이 꺼져 있거나 OS 권한이 없으면 취소만 함 (권한을 다시 허용하고 돌아오면 채워짐)
 * 오류는 안에서 처리하므로 기다리지 않아도 됨
 */
export const syncReminders = ({ force = false }: { force?: boolean } = {}): Promise<void> =>
  enqueue(async () => {
    try {
      const now = new Date();
      const locale = await getReminderLocale();
      const stamp = reminderSyncStamp(now, locale);
      // 예전 버전의 기록(알림 id 목록)은 stamp와 같을 수 없으므로 한 번 다시 채워짐
      const savedStamp = await AsyncStorage.getItem(SCHEDULED_NOTIFICATIONS_KEY);
      const osMayDropReminders = Platform.OS === "android";
      if (
        !shouldRefillReminders({ force, savedStamp, stamp, osMayDropReminders, filledSinceLaunch })
      )
        return;

      await clearReminders();
      const settings = await getNotificationSettings();
      if (!settings.enabled || !(await hasNotificationPermission())) return;
      await syncReminderChannel(locale);

      const { data: subscriptions = [] } = await getSubscriptions();
      const plan = planReminders(subscriptions, settings, now);
      for (const reminder of plan) await scheduleReminder(reminder, locale);
      // 목록을 읽지 못해도 빈 목록이 오므로, 비어 있으면 기록하지 않고 다음에 다시 확인
      if (subscriptions.length > 0) {
        await AsyncStorage.setItem(SCHEDULED_NOTIFICATIONS_KEY, stamp);
        filledSinceLaunch = true;
      }

      if (__DEV__) console.log(`[Notification] 결제 알림 ${plan.length}개 예약`);
    } catch (error) {
      console.error("[Notification] 알림 예약 오류:", error);
    }
  });
