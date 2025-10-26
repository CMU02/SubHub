import { useState, useCallback, useEffect } from "react";
import { Alert } from "react-native";
import { Subscription } from "../types/Subscription";
import {
  getSubscriptions,
  deleteSubscription,
} from "../services/subscriptionService";
import { deleteImage } from "../services/storageService";
import { extractImagePath } from "../utils/subscriptionHelpers";
import * as notificationService from "../services/notificationService";

export const useSubscriptions = () => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [shouldSync, setShouldSync] = useState<boolean>(false);

  /**
   * 구독 목록 조회
   * @param forceRefresh 캐시를 무시하고 서버에서 새로 가져올지 여부
   */
  const loadSubscriptions = useCallback(
    async (forceRefresh: boolean = false) => {
      try {
        setLoading(true);
        setError(null);

        const response = await getSubscriptions(forceRefresh);

        if (response.success && response.data) {
          setSubscriptions(response.data);
        } else {
          setError(response.error || "구독 목록을 불러오는데 실패했습니다");
        }
      } catch (err) {
        console.error("구독 목록 조회 오류:", err);
        setError("구독 목록을 불러오는데 실패했습니다");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /**
   * 구독 목록이 변경될 때마다 동기화 플래그 설정 (Requirement 6.2)
   */
  useEffect(() => {
    if (subscriptions.length > 0) {
      setShouldSync(true);
    }
  }, [subscriptions]);

  /**
   * Pull-to-Refresh 핸들러
   */
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSubscriptions(true);
    setRefreshing(false);
  }, [loadSubscriptions]);

  /**
   * 구독 삭제
   * @param subscription 삭제할 구독 정보
   */
  const handleDeleteSubscription = useCallback(
    async (subscription: Subscription) => {
      Alert.alert(
        "구독 삭제",
        `${subscription.serviceName} 구독을 삭제하시겠습니까?`,
        [
          {
            text: "취소",
            style: "cancel",
          },
          {
            text: "삭제",
            style: "destructive",
            onPress: async () => {
              try {
                setLoading(true);

                // 이미지가 있는 경우 먼저 삭제
                if (subscription.imageUrl) {
                  const imagePath = extractImagePath(subscription.imageUrl);
                  if (imagePath) {
                    await deleteImage(imagePath);
                  }
                }

                // 구독 정보 삭제
                const response = await deleteSubscription(subscription.id);

                if (!response.success) {
                  Alert.alert(
                    "오류",
                    response.error || "구독 삭제에 실패했습니다"
                  );
                  return;
                }

                // 알림 취소 (Requirement 2.3)
                try {
                  await notificationService.cancelNotification(subscription.id);
                  console.log(
                    `[useSubscriptions] 구독 ${subscription.id}의 알림 취소 완료`
                  );
                } catch (notifError) {
                  console.error(
                    "[useSubscriptions] 알림 취소 실패:",
                    notifError
                  );
                  // 알림 취소 실패는 구독 삭제를 막지 않음
                }

                // 목록 새로고침
                await loadSubscriptions();

                Alert.alert("성공", "구독이 삭제되었습니다");
              } catch (error) {
                console.error("구독 삭제 오류:", error);
                Alert.alert("오류", "구독 삭제에 실패했습니다");
              } finally {
                setLoading(false);
              }
            },
          },
        ]
      );
    },
    [loadSubscriptions]
  );

  return {
    subscriptions,
    loading,
    refreshing,
    error,
    shouldSync,
    loadSubscriptions,
    handleRefresh,
    handleDeleteSubscription,
  };
};
