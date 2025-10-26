import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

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
const DEFAULT_SETTINGS: NotificationSettings = {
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
