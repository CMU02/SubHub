import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { retryOnError } from "../utils/notificationErrorHandler";

// AsyncStorage 키
const NOTIFICATION_SETTINGS_KEY = "@subhub_notification_settings";
const NOTIFICATION_IDS_KEY = "@subhub_notification_ids";
const NOTIFICATION_HISTORY_KEY = "@subhub_notification_history";

// 타입 정의
export interface PermissionResponse {
  granted: boolean;
  canAskAgain: boolean;
}

export interface PermissionStatus {
  status: "granted" | "denied" | "undetermined";
}

export interface NotificationSettings {
  isEnabled: boolean;
  notificationTime: number; // 0-23 (hour)
  daysBeforePayment: number; // 1-7
  hasPermission: boolean;
  lastPermissionCheck: string; // ISO 8601
}

// 기본 알림 설정
export const DEFAULT_SETTINGS: NotificationSettings = {
  isEnabled: true,
  notificationTime: 9, // 오전 9시
  daysBeforePayment: 1, // 1일 전
  hasPermission: false,
  lastPermissionCheck: new Date().toISOString(),
};

/**
 * 알림 권한 요청
 * @returns 권한 허용 여부와 재요청 가능 여부
 */
export async function requestPermissions(): Promise<PermissionResponse> {
  try {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    // 권한이 아직 결정되지 않은 경우 요청
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    const granted = finalStatus === "granted";
    const canAskAgain = finalStatus !== "denied";

    // 권한 상태를 AsyncStorage에 저장
    await updatePermissionStatus(granted);

    return {
      granted,
      canAskAgain,
    };
  } catch (error) {
    console.error("알림 권한 요청 실패:", error);
    return {
      granted: false,
      canAskAgain: false,
    };
  }
}

/**
 * 현재 알림 권한 상태 확인
 * @returns 권한 상태
 */
export async function checkPermissions(): Promise<PermissionStatus> {
  try {
    const { status } = await Notifications.getPermissionsAsync();

    // 권한 상태를 AsyncStorage에 업데이트
    await updatePermissionStatus(status === "granted");

    return {
      status: status as "granted" | "denied" | "undetermined",
    };
  } catch (error) {
    console.error("알림 권한 확인 실패:", error);
    return {
      status: "undetermined",
    };
  }
}

/**
 * 권한 상태를 AsyncStorage에 저장
 * @param hasPermission 권한 허용 여부
 */
async function updatePermissionStatus(hasPermission: boolean): Promise<void> {
  try {
    const settings = await getSettings();
    const updatedSettings: NotificationSettings = {
      ...settings,
      hasPermission,
      lastPermissionCheck: new Date().toISOString(),
    };
    await AsyncStorage.setItem(
      NOTIFICATION_SETTINGS_KEY,
      JSON.stringify(updatedSettings)
    );
  } catch (error) {
    console.error("권한 상태 저장 실패:", error);
  }
}

/**
 * 알림 설정 가져오기
 * @returns 알림 설정
 */
export async function getSettings(): Promise<NotificationSettings> {
  try {
    const settingsJson = await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY);
    if (settingsJson) {
      return JSON.parse(settingsJson);
    }
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error("알림 설정 로드 실패:", error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * 알림 설정 저장
 * @param settings 저장할 알림 설정
 */
export async function saveSettings(
  settings: NotificationSettings
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      NOTIFICATION_SETTINGS_KEY,
      JSON.stringify(settings)
    );
  } catch (error) {
    console.error("알림 설정 저장 실패:", error);
    throw error;
  }
}

/**
 * 플랫폼별 알림 설정 초기화
 * Android: Notification Channel 생성
 * iOS: Notification Category 설정
 */
export async function setupPlatformNotifications(): Promise<void> {
  try {
    // Android Notification Channel 설정
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("payment-reminders", {
        name: "구독 결제 알림",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF6B6B",
        sound: "default",
        enableVibrate: true,
        enableLights: true,
        showBadge: true,
        description: "구독 서비스의 결제일 알림을 받습니다",
      });
    }

    // iOS Notification Category 설정
    if (Platform.OS === "ios") {
      await Notifications.setNotificationCategoryAsync("payment-reminder", [
        {
          identifier: "view",
          buttonTitle: "확인",
          options: {
            opensAppToForeground: true,
          },
        },
        {
          identifier: "dismiss",
          buttonTitle: "닫기",
          options: {
            opensAppToForeground: false,
          },
        },
      ]);
    }

    // 알림 핸들러 설정
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      }),
    });

    console.log("플랫폼별 알림 설정 완료");
  } catch (error) {
    console.error("플랫폼별 알림 설정 실패:", error);
    throw error;
  }
}

// 알림 ID 매핑 타입
export interface NotificationIdMap {
  [subscriptionId: string]: string; // subscriptionId -> notificationId
}

/**
 * 구독에 대한 결제 알림 예약
 * @param subscriptionId 구독 ID
 * @param serviceName 서비스명
 * @param amount 금액
 * @param paymentDay 결제일 (1-31)
 * @returns 예약된 알림 ID
 */
export async function schedulePaymentNotification(
  subscriptionId: string,
  serviceName: string,
  amount: number,
  paymentDay: number
): Promise<string | null> {
  // 재시도 로직 적용
  return retryOnError(
    async () => {
      // 알림 설정 가져오기
      const settings = await getSettings();

      // 알림이 비활성화되어 있거나 권한이 없으면 예약하지 않음
      if (!settings.isEnabled || !settings.hasPermission) {
        console.log("알림이 비활성화되어 있거나 권한이 없습니다");
        return null;
      }

      // 결제일 유효성 검사
      if (paymentDay < 1 || paymentDay > 31) {
        throw new Error("유효하지 않은 결제일입니다");
      }

      // 날짜 계산 (동적 import를 피하기 위해 여기서 직접 계산)
      const { calculateNextNotificationDate } = await import(
        "../utils/dateCalculator"
      );

      const notificationDate = calculateNextNotificationDate(
        paymentDay,
        settings.daysBeforePayment,
        settings.notificationTime
      );

      // 알림 트리거 생성
      const trigger: Notifications.DateTriggerInput = {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: notificationDate,
      };

      // 알림 콘텐츠 생성
      const content = createNotificationContent(
        serviceName,
        amount,
        paymentDay,
        settings.daysBeforePayment,
        subscriptionId
      );

      // 알림 예약
      const notificationId = await Notifications.scheduleNotificationAsync({
        content,
        trigger,
      });

      // 알림 ID를 AsyncStorage에 저장
      await saveNotificationId(subscriptionId, notificationId);

      console.log(
        `알림 예약 완료: ${serviceName} (${notificationDate.toISOString()})`
      );

      return notificationId;
    },
    2, // 최대 2회 재시도
    1000 // 1초 간격
  );
}

/**
 * 알림 ID를 AsyncStorage에 저장
 * @param subscriptionId 구독 ID
 * @param notificationId 알림 ID
 */
async function saveNotificationId(
  subscriptionId: string,
  notificationId: string
): Promise<void> {
  try {
    const idsJson = await AsyncStorage.getItem(NOTIFICATION_IDS_KEY);
    const ids: NotificationIdMap = idsJson ? JSON.parse(idsJson) : {};

    ids[subscriptionId] = notificationId;

    await AsyncStorage.setItem(NOTIFICATION_IDS_KEY, JSON.stringify(ids));
  } catch (error) {
    console.error("알림 ID 저장 실패:", error);
  }
}

/**
 * 알림 ID 가져오기
 * @param subscriptionId 구독 ID
 * @returns 알림 ID 또는 null
 */
async function getNotificationId(
  subscriptionId: string
): Promise<string | null> {
  try {
    const idsJson = await AsyncStorage.getItem(NOTIFICATION_IDS_KEY);
    if (!idsJson) return null;

    const ids: NotificationIdMap = JSON.parse(idsJson);
    return ids[subscriptionId] || null;
  } catch (error) {
    console.error("알림 ID 조회 실패:", error);
    return null;
  }
}

/**
 * 모든 알림 ID 가져오기
 * @returns 알림 ID 맵
 */
export async function getAllNotificationIds(): Promise<NotificationIdMap> {
  try {
    const idsJson = await AsyncStorage.getItem(NOTIFICATION_IDS_KEY);
    return idsJson ? JSON.parse(idsJson) : {};
  } catch (error) {
    console.error("알림 ID 목록 조회 실패:", error);
    return {};
  }
}

/**
 * 특정 구독의 알림 취소
 * @param subscriptionId 구독 ID
 */
export async function cancelNotification(
  subscriptionId: string
): Promise<void> {
  try {
    // 알림 ID 가져오기
    const notificationId = await getNotificationId(subscriptionId);

    if (!notificationId) {
      console.log(`구독 ${subscriptionId}에 대한 알림이 없습니다`);
      return;
    }

    // 알림 취소
    await Notifications.cancelScheduledNotificationAsync(notificationId);

    // AsyncStorage에서 알림 ID 삭제
    await removeNotificationId(subscriptionId);

    console.log(`알림 취소 완료: ${subscriptionId}`);
  } catch (error) {
    console.error("알림 취소 실패:", error);
    throw error;
  }
}

/**
 * 모든 예약된 알림 취소
 */
export async function cancelAllNotifications(): Promise<void> {
  try {
    // 모든 예약된 알림 취소
    await Notifications.cancelAllScheduledNotificationsAsync();

    // AsyncStorage에서 모든 알림 ID 삭제
    await AsyncStorage.removeItem(NOTIFICATION_IDS_KEY);

    console.log("모든 알림 취소 완료");
  } catch (error) {
    console.error("모든 알림 취소 실패:", error);
    throw error;
  }
}

/**
 * AsyncStorage에서 알림 ID 삭제
 * @param subscriptionId 구독 ID
 */
async function removeNotificationId(subscriptionId: string): Promise<void> {
  try {
    const idsJson = await AsyncStorage.getItem(NOTIFICATION_IDS_KEY);
    if (!idsJson) return;

    const ids: NotificationIdMap = JSON.parse(idsJson);
    delete ids[subscriptionId];

    await AsyncStorage.setItem(NOTIFICATION_IDS_KEY, JSON.stringify(ids));
  } catch (error) {
    console.error("알림 ID 삭제 실패:", error);
  }
}

/**
 * 모든 구독에 대한 알림 재예약
 * 설정 변경 시 또는 동기화 시 사용
 * @param subscriptions 구독 목록
 */
export async function rescheduleAllNotifications(
  subscriptions: Array<{
    id: string;
    service_name: string;
    price: number;
    payment_date: number | null;
  }>
): Promise<void> {
  try {
    // 먼저 모든 기존 알림 취소
    await cancelAllNotifications();

    // 알림 설정 확인
    const settings = await getSettings();
    if (!settings.isEnabled || !settings.hasPermission) {
      console.log("알림이 비활성화되어 있거나 권한이 없어 재예약하지 않습니다");
      return;
    }

    // 각 구독에 대해 알림 재예약
    let scheduledCount = 0;
    for (const subscription of subscriptions) {
      // payment_date가 없으면 스킵
      if (!subscription.payment_date) {
        continue;
      }

      try {
        await schedulePaymentNotification(
          subscription.id,
          subscription.service_name,
          subscription.price,
          subscription.payment_date
        );
        scheduledCount++;
      } catch (error) {
        console.error(
          `구독 ${subscription.service_name} 알림 예약 실패:`,
          error
        );
      }
    }

    console.log(`${scheduledCount}개의 알림 재예약 완료`);
  } catch (error) {
    console.error("알림 재예약 실패:", error);
    throw error;
  }
}

/**
 * 알림 콘텐츠 생성
 * @param serviceName 서비스명
 * @param amount 금액
 * @param paymentDay 결제일
 * @param daysBeforePayment 결제일 며칠 전
 * @param subscriptionId 구독 ID
 * @returns 알림 콘텐츠
 */
export function createNotificationContent(
  serviceName: string,
  amount: number,
  paymentDay: number,
  daysBeforePayment: number,
  subscriptionId: string
): Notifications.NotificationContentInput {
  // 금액 포맷팅
  const formattedAmount = amount.toLocaleString("ko-KR");

  // 알림 제목 및 본문 생성
  let title: string;
  let body: string;

  if (daysBeforePayment === 0) {
    title = "오늘은 결제일입니다!";
    body = `${serviceName} 결제가 오늘 예정되어 있습니다. (${formattedAmount}원)`;
  } else if (daysBeforePayment === 1) {
    title = "내일은 결제일입니다";
    body = `${serviceName} 결제가 내일 예정되어 있습니다. (${formattedAmount}원)`;
  } else {
    title = "구독 결제 예정 알림";
    body = `${serviceName} 결제일이 ${daysBeforePayment}일 남았습니다. (${formattedAmount}원)`;
  }

  const content: Notifications.NotificationContentInput = {
    title,
    body,
    data: {
      subscriptionId,
      serviceName,
      amount,
      paymentDay,
      type: "payment-reminder",
      timestamp: new Date().toISOString(),
    },
    sound: "default",
    priority: Notifications.AndroidNotificationPriority.HIGH,
    categoryIdentifier: Platform.OS === "ios" ? "payment-reminder" : undefined,
  };

  // Android 채널 설정
  if (Platform.OS === "android") {
    (content as any).channelId = "payment-reminders";
  }

  return content;
}

/**
 * 알림 응답 핸들러
 * 알림 탭 시 호출되는 함수
 * @param response 알림 응답
 * @param navigation 네비게이션 객체 (optional)
 * @returns 구독 ID
 */
export function handleNotificationResponse(
  response: Notifications.NotificationResponse
): string | null {
  try {
    const data = response.notification.request.content.data;

    // 알림 데이터에서 구독 ID 추출
    const subscriptionId = data.subscriptionId as string;

    if (!subscriptionId) {
      console.error("알림 데이터에 구독 ID가 없습니다");
      return null;
    }

    console.log(`알림 탭: 구독 ID ${subscriptionId}`);

    // 알림을 읽음으로 표시 (Task 5에서 구현 예정)
    // markNotificationAsRead(subscriptionId);

    return subscriptionId;
  } catch (error) {
    console.error("알림 응답 처리 실패:", error);
    return null;
  }
}

/**
 * 알림 리스너 설정
 * 앱에서 알림 수신 및 탭 이벤트를 처리하기 위한 리스너 등록
 * @param onNotificationReceived 알림 수신 시 콜백
 * @param onNotificationTapped 알림 탭 시 콜백
 * @returns 리스너 구독 객체들
 */
export function setupNotificationListeners(
  onNotificationReceived?: (notification: Notifications.Notification) => void,
  onNotificationTapped?: (response: Notifications.NotificationResponse) => void
): {
  receivedSubscription: Notifications.Subscription;
  responseSubscription: Notifications.Subscription;
} {
  // 알림 수신 리스너
  const receivedSubscription = Notifications.addNotificationReceivedListener(
    (notification) => {
      console.log("알림 수신:", notification);
      if (onNotificationReceived) {
        onNotificationReceived(notification);
      }
    }
  );

  // 알림 탭 리스너
  const responseSubscription =
    Notifications.addNotificationResponseReceivedListener((response) => {
      console.log("알림 탭:", response);
      const subscriptionId = handleNotificationResponse(response);
      if (onNotificationTapped && subscriptionId) {
        onNotificationTapped(response);
      }
    });

  return {
    receivedSubscription,
    responseSubscription,
  };
}

/**
 * 알림 리스너 제거
 * @param subscriptions 리스너 구독 객체들
 */
export function removeNotificationListeners(subscriptions: {
  receivedSubscription: Notifications.Subscription;
  responseSubscription: Notifications.Subscription;
}): void {
  subscriptions.receivedSubscription.remove();
  subscriptions.responseSubscription.remove();
}

// 알림 내역 타입
export interface NotificationHistory {
  id: string; // 알림 고유 ID
  subscriptionId: string;
  serviceName: string;
  amount: number;
  paymentDay: number;
  sentAt: string; // ISO 8601
  isRead: boolean;
  title: string;
  body: string;
}

/**
 * 알림 내역 저장
 * @param notification 알림 정보
 */
export async function saveNotificationHistory(
  notification: Omit<NotificationHistory, "id" | "sentAt" | "isRead">
): Promise<void> {
  try {
    // 기존 알림 내역 가져오기
    const historyJson = await AsyncStorage.getItem(NOTIFICATION_HISTORY_KEY);
    const history: NotificationHistory[] = historyJson
      ? JSON.parse(historyJson)
      : [];

    // 새 알림 내역 생성
    const newNotification: NotificationHistory = {
      ...notification,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      sentAt: new Date().toISOString(),
      isRead: false,
    };

    // 내역에 추가 (최신순)
    history.unshift(newNotification);

    // 30일 이상 된 알림은 자동 삭제
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const filteredHistory = history.filter((item) => {
      const sentDate = new Date(item.sentAt);
      return sentDate >= thirtyDaysAgo;
    });

    // 저장
    await AsyncStorage.setItem(
      NOTIFICATION_HISTORY_KEY,
      JSON.stringify(filteredHistory)
    );

    console.log("알림 내역 저장 완료:", newNotification.id);
  } catch (error) {
    console.error("알림 내역 저장 실패:", error);
  }
}

/**
 * 알림 내역 조회
 * @returns 최근 30일 이내의 알림 내역 (날짜 기준 내림차순)
 */
export async function getNotificationHistory(): Promise<NotificationHistory[]> {
  try {
    const historyJson = await AsyncStorage.getItem(NOTIFICATION_HISTORY_KEY);
    if (!historyJson) {
      return [];
    }

    const history: NotificationHistory[] = JSON.parse(historyJson);

    // 30일 이내의 알림만 필터링
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const filteredHistory = history.filter((item) => {
      const sentDate = new Date(item.sentAt);
      return sentDate >= thirtyDaysAgo;
    });

    // 날짜 기준 내림차순 정렬 (최신순)
    filteredHistory.sort((a, b) => {
      return new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime();
    });

    return filteredHistory;
  } catch (error) {
    console.error("알림 내역 조회 실패:", error);
    return [];
  }
}

/**
 * 읽지 않은 알림 개수 조회
 * @returns 읽지 않은 알림 개수
 */
export async function getUnreadNotificationCount(): Promise<number> {
  try {
    const history = await getNotificationHistory();
    return history.filter((item) => !item.isRead).length;
  } catch (error) {
    console.error("읽지 않은 알림 개수 조회 실패:", error);
    return 0;
  }
}

/**
 * 알림을 읽음으로 표시
 * @param notificationId 알림 ID
 */
export async function markAsRead(notificationId: string): Promise<void> {
  try {
    const historyJson = await AsyncStorage.getItem(NOTIFICATION_HISTORY_KEY);
    if (!historyJson) {
      return;
    }

    const history: NotificationHistory[] = JSON.parse(historyJson);

    // 해당 알림 찾아서 읽음 처리
    const updatedHistory = history.map((item) => {
      if (item.id === notificationId) {
        return { ...item, isRead: true };
      }
      return item;
    });

    await AsyncStorage.setItem(
      NOTIFICATION_HISTORY_KEY,
      JSON.stringify(updatedHistory)
    );

    console.log("알림 읽음 처리 완료:", notificationId);
  } catch (error) {
    console.error("알림 읽음 처리 실패:", error);
  }
}

/**
 * 모든 알림을 읽음으로 표시
 */
export async function markAllAsRead(): Promise<void> {
  try {
    const historyJson = await AsyncStorage.getItem(NOTIFICATION_HISTORY_KEY);
    if (!historyJson) {
      return;
    }

    const history: NotificationHistory[] = JSON.parse(historyJson);

    // 모든 알림을 읽음 처리
    const updatedHistory = history.map((item) => ({
      ...item,
      isRead: true,
    }));

    await AsyncStorage.setItem(
      NOTIFICATION_HISTORY_KEY,
      JSON.stringify(updatedHistory)
    );

    console.log("모든 알림 읽음 처리 완료");
  } catch (error) {
    console.error("모든 알림 읽음 처리 실패:", error);
  }
}

/**
 * 오래된 알림 정리
 * 30일 이상 된 알림을 자동으로 삭제
 */
export async function cleanupOldNotifications(): Promise<void> {
  try {
    const historyJson = await AsyncStorage.getItem(NOTIFICATION_HISTORY_KEY);
    if (!historyJson) {
      return;
    }

    const history: NotificationHistory[] = JSON.parse(historyJson);

    // 30일 이내의 알림만 유지
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const filteredHistory = history.filter((item) => {
      const sentDate = new Date(item.sentAt);
      return sentDate >= thirtyDaysAgo;
    });

    const removedCount = history.length - filteredHistory.length;

    if (removedCount > 0) {
      await AsyncStorage.setItem(
        NOTIFICATION_HISTORY_KEY,
        JSON.stringify(filteredHistory)
      );
      console.log(`${removedCount}개의 오래된 알림 삭제 완료`);
    } else {
      console.log("삭제할 오래된 알림이 없습니다");
    }
  } catch (error) {
    console.error("오래된 알림 정리 실패:", error);
  }
}

/**
 * 개별 알림 삭제
 * @param notificationId 알림 ID
 */
export async function deleteNotification(
  notificationId: string
): Promise<void> {
  try {
    const historyJson = await AsyncStorage.getItem(NOTIFICATION_HISTORY_KEY);
    if (!historyJson) {
      return;
    }

    const history: NotificationHistory[] = JSON.parse(historyJson);

    // 해당 알림 제외하고 필터링
    const updatedHistory = history.filter((item) => item.id !== notificationId);

    await AsyncStorage.setItem(
      NOTIFICATION_HISTORY_KEY,
      JSON.stringify(updatedHistory)
    );

    console.log("알림 삭제 완료:", notificationId);
  } catch (error) {
    console.error("알림 삭제 실패:", error);
    throw error;
  }
}

/**
 * 모든 알림 삭제
 */
export async function deleteAllNotifications(): Promise<void> {
  try {
    await AsyncStorage.removeItem(NOTIFICATION_HISTORY_KEY);
    console.log("모든 알림 삭제 완료");
  } catch (error) {
    console.error("모든 알림 삭제 실패:", error);
    throw error;
  }
}

/**
 * 알림 동기화
 * 모든 구독의 알림 스케줄을 확인하고 누락된 알림을 재예약
 * @param subscriptions 구독 목록
 */
export async function syncNotifications(
  subscriptions: Array<{
    id: string;
    service_name: string;
    price: number;
    payment_date: number | null;
  }>
): Promise<void> {
  // 재시도 로직 적용
  return retryOnError(
    async () => {
      // 알림 설정 확인
      const settings = await getSettings();
      if (!settings.isEnabled || !settings.hasPermission) {
        console.log(
          "알림이 비활성화되어 있거나 권한이 없어 동기화하지 않습니다"
        );
        return;
      }

      // 현재 예약된 알림 ID 목록
      const notificationIds = await getAllNotificationIds();
      const scheduledSubscriptionIds = Object.keys(notificationIds);

      // 구독 ID 목록
      const subscriptionIds = subscriptions
        .filter((s) => s.payment_date !== null)
        .map((s) => s.id);

      // 누락된 구독 찾기 (구독은 있지만 알림이 없는 경우)
      const missingSubscriptions = subscriptions.filter(
        (s) =>
          s.payment_date !== null && !scheduledSubscriptionIds.includes(s.id)
      );

      // 삭제된 구독 찾기 (알림은 있지만 구독이 없는 경우)
      const deletedSubscriptionIds = scheduledSubscriptionIds.filter(
        (id) => !subscriptionIds.includes(id)
      );

      // 삭제된 구독의 알림 취소
      for (const subscriptionId of deletedSubscriptionIds) {
        try {
          await cancelNotification(subscriptionId);
        } catch (error) {
          console.error(`알림 취소 실패 (${subscriptionId}):`, error);
          // 개별 취소 실패는 무시하고 계속 진행
        }
      }

      // 누락된 구독의 알림 예약
      for (const subscription of missingSubscriptions) {
        try {
          await schedulePaymentNotification(
            subscription.id,
            subscription.service_name,
            subscription.price,
            subscription.payment_date!
          );
        } catch (error) {
          console.error(
            `알림 예약 실패 (${subscription.service_name}):`,
            error
          );
          // 개별 예약 실패는 무시하고 계속 진행
        }
      }

      console.log(
        `알림 동기화 완료: ${missingSubscriptions.length}개 추가, ${deletedSubscriptionIds.length}개 삭제`
      );
    },
    2, // 최대 2회 재시도
    1000 // 1초 간격
  );
}

/**
 * 배지 카운트 업데이트
 * 읽지 않은 알림 수를 앱 아이콘 배지에 표시
 */
export async function updateBadgeCount(): Promise<void> {
  try {
    const unreadCount = await getUnreadNotificationCount();
    await Notifications.setBadgeCountAsync(unreadCount);
    console.log(`배지 카운트 업데이트: ${unreadCount}`);
  } catch (error) {
    console.error("배지 카운트 업데이트 실패:", error);
  }
}

/**
 * 배지 제거
 * 앱 아이콘 배지를 0으로 설정
 */
export async function clearBadge(): Promise<void> {
  try {
    await Notifications.setBadgeCountAsync(0);
    console.log("배지 제거 완료");
  } catch (error) {
    console.error("배지 제거 실패:", error);
  }
}
