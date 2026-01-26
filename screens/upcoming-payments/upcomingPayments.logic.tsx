import { useState, useEffect, useCallback } from "react";
import { Alert } from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../../navigations/MainStack";
import { useTranslation } from "../../hooks/useTranslation";
import { getSubscriptions } from "../../services/subscriptionService";
import {
  getUpcomingPayments,
  getNotificationSettings,
  saveNotificationSettings,
  requestNotificationPermission,
  rescheduleAllNotifications,
} from "../../services/notificationService";
import { UpcomingPaymentItem } from "../../types/screens/upcoming-payments";
import UpcomingPaymentsScreen from "./upcomingPayments.screen";

const DAYS_AHEAD = 7; // 7일 이내 결제 예정 표시

const UpcomingPaymentsLogic = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const { t } = useTranslation();

  const [upcomingPayments, setUpcomingPayments] = useState<
    UpcomingPaymentItem[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notificationEnabled, setNotificationEnabled] = useState(true);

  /**
   * 결제 예정 목록 로드
   */
  const loadUpcomingPayments = useCallback(async () => {
    try {
      const response = await getSubscriptions();
      if (response.success && response.data) {
        const upcoming = getUpcomingPayments(response.data, DAYS_AHEAD);
        setUpcomingPayments(upcoming);
      }
    } catch (error) {
      console.error("결제 예정 목록 로드 오류:", error);
    }
  }, []);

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
      await Promise.all([loadUpcomingPayments(), loadNotificationSettings()]);
      setIsLoading(false);
    };

    initializeData();
  }, [loadUpcomingPayments, loadNotificationSettings]);

  /**
   * 화면 포커스 시 데이터 새로고침
   */
  useFocusEffect(
    useCallback(() => {
      loadUpcomingPayments();
    }, [loadUpcomingPayments]),
  );

  /**
   * 새로고침 핸들러
   */
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadUpcomingPayments();
    setIsRefreshing(false);
  }, [loadUpcomingPayments]);

  /**
   * 알림 토글 핸들러
   */
  const handleToggleNotification = useCallback(
    async (enabled: boolean) => {
      try {
        if (enabled) {
          // 알림 권한 요청
          const hasPermission = await requestNotificationPermission();
          if (!hasPermission) {
            Alert.alert(
              t("common.error"),
              t("upcomingPayments.permissionDenied"),
            );
            return;
          }

          // 모든 구독에 대해 알림 재스케줄링
          const response = await getSubscriptions();
          if (response.success && response.data) {
            await rescheduleAllNotifications(response.data);
          }
        }

        // 설정 저장
        const currentSettings = await getNotificationSettings();
        await saveNotificationSettings({
          ...currentSettings,
          enabled,
        });

        setNotificationEnabled(enabled);

        Alert.alert(
          t("common.success"),
          enabled
            ? t("upcomingPayments.notificationEnabled")
            : t("upcomingPayments.notificationDisabled"),
        );
      } catch (error) {
        console.error("알림 설정 변경 오류:", error);
        Alert.alert(t("common.error"), t("errors.generic"));
      }
    },
    [t],
  );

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
    />
  );
};

export default UpcomingPaymentsLogic;
