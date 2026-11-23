import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../../navigations/MainStack";
import { useTranslation } from "../../hooks/useTranslation";
import { useSubscriptionStore } from "../../stores/useSubscriptionStore";
import { getSubscriptions } from "../../services/subscriptionService";
import {
  getUpcomingPayments,
  getNotificationSettings,
  saveNotificationSettings,
  requestNotificationPermission,
  rescheduleAllNotifications,
  sendTestNotification,
} from "../../services/notificationService";
import { UpcomingPaymentItem } from "../../types/screens/upcoming-payments";
import UpcomingPaymentsScreen from "./upcomingPayments.screen";

const DAYS_AHEAD = 7;

// 결과 모달 상태 타입
interface ResultModalState {
  visible: boolean;
  type: "success" | "error";
  messageKey: string;
}

const UpcomingPaymentsLogic = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const { t } = useTranslation();

  // Zustand store에서 구독 데이터 사용
  const { subscriptions, loadSubscriptions } = useSubscriptionStore();

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notificationEnabled, setNotificationEnabled] = useState(false);

  // 결과 모달 상태
  const [resultModal, setResultModal] = useState<ResultModalState>({
    visible: false,
    type: "success",
    messageKey: "",
  });

  // store의 구독 데이터로 결제 예정 목록 계산
  const upcomingPayments = useMemo<UpcomingPaymentItem[]>(() => {
    return getUpcomingPayments(subscriptions, DAYS_AHEAD);
  }, [subscriptions]);

  /**
   * 알림 설정 로드
   */
  const loadNotificationSettings = useCallback(async () => {
    try {
      const settings = await getNotificationSettings();
      setNotificationEnabled(settings.enabled);
    } catch (error) {
      console.error("알림 설정 로드 오류:", error);
    }
  }, []);

  /**
   * 초기 데이터 로드
   */
  useEffect(() => {
    const initializeData = async () => {
      setIsLoading(true);
      await Promise.all([loadSubscriptions(), loadNotificationSettings()]);
      setIsLoading(false);
    };

    initializeData();
  }, [loadSubscriptions, loadNotificationSettings]);

  /**
   * 화면 포커스 시 데이터 새로고침
   */
  useFocusEffect(
    useCallback(() => {
      loadSubscriptions();
    }, [loadSubscriptions]),
  );

  /**
   * 새로고침 핸들러
   */
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadSubscriptions();
    setIsRefreshing(false);
  }, [loadSubscriptions]);

  /**
   * 결과 모달 닫기
   */
  const closeResultModal = useCallback(() => {
    setResultModal((prev) => ({ ...prev, visible: false }));
  }, []);

  /**
   * 알림 토글 핸들러
   */
  const handleToggleNotification = useCallback(async (enabled: boolean) => {
    try {
      if (enabled) {
        const hasPermission = await requestNotificationPermission();
        if (!hasPermission) {
          setResultModal({
            visible: true,
            type: "error",
            messageKey: "upcomingPayments.permissionDenied",
          });
          return;
        }

        const response = await getSubscriptions();
        if (response.success && response.data) {
          await rescheduleAllNotifications(response.data);
        }
      }

      const currentSettings = await getNotificationSettings();
      await saveNotificationSettings({
        ...currentSettings,
        enabled,
      });

      setNotificationEnabled(enabled);

      setResultModal({
        visible: true,
        type: "success",
        messageKey: enabled
          ? "upcomingPayments.notificationEnabled"
          : "upcomingPayments.notificationDisabled",
      });
    } catch (error) {
      console.error("알림 설정 변경 오류:", error);
      setResultModal({
        visible: true,
        type: "error",
        messageKey: "errors.generic",
      });
    }
  }, []);

  /**
   * 테스트 알림 발송
   */
  const handleTestNotification = useCallback(async () => {
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) {
      setResultModal({
        visible: true,
        type: "error",
        messageKey: "upcomingPayments.permissionDenied",
      });
      return;
    }

    const success = await sendTestNotification();
    setResultModal({
      visible: true,
      type: success ? "success" : "error",
      messageKey: success
        ? "upcomingPayments.testNotificationSent"
        : "errors.generic",
    });
  }, []);

  /**
   * 구독 상세 화면으로 이동
   */
  const handleSubscriptionPress = useCallback(
    (subscriptionId: string) => {
      navigation.navigate("SubscriptionDetail", { subscriptionId });
    },
    [navigation],
  );

  return (
    <UpcomingPaymentsScreen
      upcomingPayments={upcomingPayments}
      isLoading={isLoading}
      onRefresh={handleRefresh}
      isRefreshing={isRefreshing}
      notificationEnabled={notificationEnabled}
      onToggleNotification={handleToggleNotification}
      onSubscriptionPress={handleSubscriptionPress}
      resultModal={resultModal}
      onCloseResultModal={closeResultModal}
      onTestNotification={handleTestNotification}
    />
  );
};

export default UpcomingPaymentsLogic;
