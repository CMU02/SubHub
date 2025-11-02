import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import * as NotificationService from "../services/notificationService";
import {
  handleNotificationError,
  isPermissionError,
  NotificationErrorCode,
} from "../utils/notificationErrorHandler";
import { useToast } from "./ToastProvider";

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
  const toast = useToast();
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
      const { message } = handleNotificationError(error);
      toast.showError(message);
      throw error;
    }
  };

  // 모든 알림 읽음 처리
  const markAllAsRead = async () => {
    try {
      await NotificationService.markAllAsRead();
      await loadNotifications();
      toast.showSuccess("모든 알림을 읽음으로 표시했습니다");
    } catch (error) {
      console.error("모든 알림 읽음 처리 실패:", error);
      const { message } = handleNotificationError(error);
      toast.showError(message);
      throw error;
    }
  };

  // 알림 삭제
  const deleteNotification = async (notificationId: string) => {
    try {
      await NotificationService.deleteNotification(notificationId);
      await loadNotifications();
      toast.showSuccess("알림을 삭제했습니다");
    } catch (error) {
      console.error("알림 삭제 실패:", error);
      const { message } = handleNotificationError(error);
      toast.showError(message);
      throw error;
    }
  };

  // 모든 알림 삭제
  const deleteAllNotifications = async () => {
    try {
      await NotificationService.deleteAllNotifications();
      await loadNotifications();
      toast.showSuccess("모든 알림을 삭제했습니다");
    } catch (error) {
      console.error("모든 알림 삭제 실패:", error);
      const { message } = handleNotificationError(error);
      toast.showError(message);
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

      if (newSettings.isEnabled) {
        toast.showSuccess("알림이 활성화되었습니다");
      } else {
        toast.showInfo("알림이 비활성화되었습니다");
      }
    } catch (error) {
      console.error("알림 토글 실패:", error);
      const { message } = handleNotificationError(error);
      toast.showError(message);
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
      toast.showSuccess(`알림 시간이 ${hour}시로 변경되었습니다`);
    } catch (error) {
      console.error("알림 시간 설정 실패:", error);
      const { message } = handleNotificationError(error);
      toast.showError(message);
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
      toast.showSuccess(`알림 전송 시점이 ${days}일 전으로 변경되었습니다`);
    } catch (error) {
      console.error("알림 전송 시점 설정 실패:", error);
      const { message } = handleNotificationError(error);
      toast.showError(message);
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

      if (result.granted) {
        toast.showSuccess("알림 권한이 허용되었습니다");
      } else if (!result.canAskAgain) {
        toast.showWarning("설정에서 알림 권한을 허용해주세요");
      } else {
        toast.showInfo("알림 권한이 거부되었습니다");
      }

      return result.granted;
    } catch (error) {
      console.error("권한 요청 실패:", error);
      const { message, suggestion } = handleNotificationError(error);

      if (isPermissionError(error) && suggestion) {
        toast.showError(`${message}\n${suggestion}`, 5000);
      } else {
        toast.showError(message);
      }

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
      const notificationId =
        await NotificationService.schedulePaymentNotification(
          subscriptionId,
          serviceName,
          amount,
          paymentDay
        );

      if (notificationId) {
        toast.showSuccess(`${serviceName} 결제 알림이 예약되었습니다`);
      }
    } catch (error) {
      console.error("알림 예약 실패:", error);
      const { message, code } = handleNotificationError(error);

      // 권한 에러인 경우 권한 요청 안내
      if (isPermissionError(error)) {
        toast.showWarning("알림 권한을 허용하면 결제 알림을 받을 수 있습니다");
      } else if (code === NotificationErrorCode.INVALID_DATE) {
        toast.showError(message);
      } else {
        // 다른 에러는 조용히 처리 (사용자 경험 방해하지 않음)
        console.error("알림 예약 에러:", message);
      }

      throw error;
    }
  };

  // 알림 취소
  const cancelNotification = async (subscriptionId: string) => {
    try {
      await NotificationService.cancelNotification(subscriptionId);
    } catch (error) {
      console.error("알림 취소 실패:", error);
      // 알림 취소 실패는 조용히 처리 (사용자 경험 방해하지 않음)
      const { message } = handleNotificationError(error);
      console.error("알림 취소 에러:", message);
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
      const count = subscriptions.filter((s) => s.payment_date !== null).length;
      if (count > 0) {
        toast.showSuccess(`${count}개의 알림이 재예약되었습니다`);
      }
    } catch (error) {
      console.error("알림 재예약 실패:", error);
      const { message } = handleNotificationError(error);
      toast.showError(message);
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
      // 동기화는 백그라운드 작업이므로 Toast 표시하지 않음
    } catch (error) {
      console.error("알림 동기화 실패:", error);
      // 동기화 실패는 조용히 처리 (사용자 경험 방해하지 않음)
      const { message } = handleNotificationError(error);
      console.error("알림 동기화 에러:", message);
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
