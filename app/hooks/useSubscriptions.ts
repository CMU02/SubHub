import { useCallback, useState } from "react";
import { syncReminders } from "../services/notificationService";
import { deleteSubscription, getSubscriptions } from "../services/subscriptionService";
import type { Subscription } from "../types/Subscription";

// 삭제 모달 상태 타입
export interface DeleteModalState {
  visible: boolean;
  subscription: Subscription | null;
}

export const useSubscriptions = () => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // 삭제 모달 상태
  const [deleteModal, setDeleteModal] = useState<DeleteModalState>({
    visible: false,
    subscription: null,
  });

  // 결과 모달 상태 (성공/실패 알림)
  const [resultModal, setResultModal] = useState<{
    visible: boolean;
    type: "success" | "error";
    message: string;
  }>({
    visible: false,
    type: "success",
    message: "",
  });

  /**
   * 구독 목록 조회
   */
  const loadSubscriptions = useCallback(async (forceRefresh: boolean = false) => {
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
  }, []);

  /**
   * Pull-to-Refresh 핸들러
   */
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSubscriptions(true);
    setRefreshing(false);
  }, [loadSubscriptions]);

  /**
   * 삭제 모달 열기
   */
  const openDeleteModal = useCallback((subscription: Subscription) => {
    setDeleteModal({ visible: true, subscription });
  }, []);

  /**
   * 삭제 모달 닫기
   */
  const closeDeleteModal = useCallback(() => {
    setDeleteModal({ visible: false, subscription: null });
  }, []);

  /**
   * 결과 모달 닫기
   */
  const closeResultModal = useCallback(() => {
    setResultModal((prev) => ({ ...prev, visible: false }));
  }, []);

  /**
   * 구독 삭제 실행
   */
  const confirmDeleteSubscription = useCallback(async () => {
    if (!deleteModal.subscription) return;

    try {
      setLoading(true);
      closeDeleteModal();

      const response = await deleteSubscription(deleteModal.subscription.id);

      if (!response.success) {
        setResultModal({
          visible: true,
          type: "error",
          message: "subscription.deleteError",
        });
        return;
      }

      void syncReminders({ force: true });
      await loadSubscriptions();

      setResultModal({
        visible: true,
        type: "success",
        message: "subscription.deleteSuccess",
      });
    } catch (error) {
      console.error("구독 삭제 오류:", error);
      setResultModal({
        visible: true,
        type: "error",
        message: "subscription.deleteError",
      });
    } finally {
      setLoading(false);
    }
  }, [deleteModal.subscription, closeDeleteModal, loadSubscriptions]);

  return {
    subscriptions,
    loading,
    refreshing,
    error,
    loadSubscriptions,
    handleRefresh,
    // 삭제 모달 관련
    deleteModal,
    openDeleteModal,
    closeDeleteModal,
    confirmDeleteSubscription,
    // 결과 모달 관련
    resultModal,
    closeResultModal,
  };
};
