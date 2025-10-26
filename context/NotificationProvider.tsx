import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import * as NotificationService from "../services/notificationService";

// NotificationContext 타입 정의
export interface NotificationContextType {
  // 알림 내역
  notifications: NotificationService.NotificationHistory[];
  unreadCount: number;

  // 알림 설정
  settings: NotificationService.NotificationSettings;
  isEnabled: boolean;
  hasPermission: boolean;

  // 알림 내역 관리
  loadNotifications: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  deleteAllNotifications: () => Promise<void>;

  // 알림 설정 관리
  toggleNotifications: () => Promise<void>;
  setNotificationTime: (hour: number) => Promise<void>;
  setDaysBeforePayment: (days: number) => Promise<void>;
  requestPermissions: () => Promise<boolean>;

  // 알림 스케줄링
  scheduleNotification: (
    subscriptionId: string,
    serviceName: string,
    amount: number,
    paymentDay: number
  ) => Promise<void>;
  cancelNotification: (subscriptionId: string) => Promise<void>;
  rescheduleAllNotifications: (
    subscriptions: Array<{
      id: string;
      service_name: string;
      price: number;
      payment_date: number | null;
    }>
  ) => Promise<void>;
  syncNotifications: (
    subscriptions: Array<{
      id: string;
      service_name: string;
      price: number;
      payment_date: number | null;
    }>
  ) => Promise<void>;

  // 로딩 상태
  isLoading: boolean;
}

// Context 생성
const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

// Provider Props
interface NotificationProviderProps {
  children: ReactNode;
}

// NotificationProvider 컴포넌트
export function NotificationProvider({ children }: NotificationProviderProps) {
  const [notifications, setNotifications] = useState<
    NotificationService.NotificationHistory[]
  >([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [settings, setSettings] =
    useState<NotificationService.NotificationSettings>(
      NotificationService.DEFAULT_SETTINGS
    );
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // 초기 로드
  useEffect(() => {
    initializeNotifications();
  }, []);

  // 초기화
  const initializeNotifications = async () => {
    try {
      setIsLoading(true);

      // 플랫폼별 알림 설정
      await NotificationService.setupPlatformNotifications();

      // 설정 로드
      const loadedSettings = await NotificationService.getSettings();
      setSettings(loadedSettings);

      // 권한 확인 (Requirement 6.1)
      if (loadedSettings.hasPermission) {
        // 권한이 있는 경우에만 동기화 실행
        // 구독 목록은 useSubscriptions 훅에서 가져오므로
        // 여기서는 권한 확인만 수행
        console.log("[NotificationProvider] 알림 권한 확인 완료");
      }

      // 알림 내역 로드
      await loadNotifications();

      // 오래된 알림 정리
      await NotificationService.cleanupOldNotifications();
    } catch (error) {
      console.error("알림 초기화 실패:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // 알림 내역 로드
  const loadNotifications = async () => {
    try {
      const history = await NotificationService.getNotificationHistory();
      setNotifications(history);

      const count = await NotificationService.getUnreadNotificationCount();
      setUnreadCount(count);

      // 배지 카운트 업데이트
      await NotificationService.updateBadgeCount();
    } catch (error) {
      console.error("알림 내역 로드 실패:", error);
    }
  };

  // 알림 읽음 처리
  const markAsRead = async (notificationId: string) => {
    try {
      await NotificationService.markAsRead(notificationId);
      await loadNotifications();
    } catch (error) {
      console.error("알림 읽음 처리 실패:", error);
      throw error;
    }
  };

  // 모든 알림 읽음 처리
  const markAllAsRead = async () => {
    try {
      await NotificationService.markAllAsRead();
      await loadNotifications();
    } catch (error) {
      console.error("모든 알림 읽음 처리 실패:", error);
      throw error;
    }
  };

  // 알림 삭제
  const deleteNotification = async (notificationId: string) => {
    try {
      await NotificationService.deleteNotification(notificationId);
      await loadNotifications();
    } catch (error) {
      console.error("알림 삭제 실패:", error);
      throw error;
    }
  };

  // 모든 알림 삭제
  const deleteAllNotifications = async () => {
    try {
      await NotificationService.deleteAllNotifications();
      await loadNotifications();
    } catch (error) {
      console.error("모든 알림 삭제 실패:", error);
      throw error;
    }
  };

  // 알림 활성화/비활성화 토글
  const toggleNotifications = async () => {
    try {
      const newSettings = {
        ...settings,
        isEnabled: !settings.isEnabled,
      };
      await NotificationService.saveSettings(newSettings);
      setSettings(newSettings);
    } catch (error) {
      console.error("알림 토글 실패:", error);
      throw error;
    }
  };

  // 알림 시간 설정
  const setNotificationTime = async (hour: number) => {
    try {
      const newSettings = {
        ...settings,
        notificationTime: hour,
      };
      await NotificationService.saveSettings(newSettings);
      setSettings(newSettings);
    } catch (error) {
      console.error("알림 시간 설정 실패:", error);
      throw error;
    }
  };

  // 알림 전송 시점 설정
  const setDaysBeforePayment = async (days: number) => {
    try {
      const newSettings = {
        ...settings,
        daysBeforePayment: days,
      };
      await NotificationService.saveSettings(newSettings);
      setSettings(newSettings);
    } catch (error) {
      console.error("알림 전송 시점 설정 실패:", error);
      throw error;
    }
  };

  // 권한 요청
  const requestPermissions = async (): Promise<boolean> => {
    try {
      const result = await NotificationService.requestPermissions();

      // 설정 업데이트
      const updatedSettings = await NotificationService.getSettings();
      setSettings(updatedSettings);

      return result.granted;
    } catch (error) {
      console.error("권한 요청 실패:", error);
      return false;
    }
  };

  // 알림 예약
  const scheduleNotification = async (
    subscriptionId: string,
    serviceName: string,
    amount: number,
    paymentDay: number
  ) => {
    try {
      await NotificationService.schedulePaymentNotification(
        subscriptionId,
        serviceName,
        amount,
        paymentDay
      );
    } catch (error) {
      console.error("알림 예약 실패:", error);
      throw error;
    }
  };

  // 알림 취소
  const cancelNotification = async (subscriptionId: string) => {
    try {
      await NotificationService.cancelNotification(subscriptionId);
    } catch (error) {
      console.error("알림 취소 실패:", error);
      throw error;
    }
  };

  // 모든 알림 재예약
  const rescheduleAllNotifications = async (
    subscriptions: Array<{
      id: string;
      service_name: string;
      price: number;
      payment_date: number | null;
    }>
  ) => {
    try {
      await NotificationService.rescheduleAllNotifications(subscriptions);
    } catch (error) {
      console.error("알림 재예약 실패:", error);
      throw error;
    }
  };

  // 알림 동기화
  const syncNotifications = async (
    subscriptions: Array<{
      id: string;
      service_name: string;
      price: number;
      payment_date: number | null;
    }>
  ) => {
    try {
      await NotificationService.syncNotifications(subscriptions);
    } catch (error) {
      console.error("알림 동기화 실패:", error);
      throw error;
    }
  };

  const value: NotificationContextType = {
    notifications,
    unreadCount,
    settings,
    isEnabled: settings.isEnabled,
    hasPermission: settings.hasPermission,
    loadNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
    toggleNotifications,
    setNotificationTime,
    setDaysBeforePayment,
    requestPermissions,
    scheduleNotification,
    cancelNotification,
    rescheduleAllNotifications,
    syncNotifications,
    isLoading,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

// useNotification 훅
export function useNotification(): NotificationContextType {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error(
      "useNotification must be used within a NotificationProvider"
    );
  }
  return context;
}
