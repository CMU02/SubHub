/**
 * 구독 목록 전역 상태 관리 (Zustand)
 * - 단일 진실 소스로 모든 화면에서 동일한 구독 데이터 공유
 * - 기존 useSubscriptions 훅의 데이터 불일치 문제 해결
 */
import { create } from "zustand";
import { syncReminders } from "../services/notificationService";
import {
  deleteSubscription as deleteSubscriptionService,
  getSubscriptions,
} from "../services/subscriptionService";
import type { Subscription } from "../types/Subscription";

// 삭제 모달 상태 타입
export interface DeleteModalState {
  visible: boolean;
  subscription: Subscription | null;
}

// 결과 모달 상태 타입
export interface ResultModalState {
  visible: boolean;
  type: "success" | "error";
  message: string;
}

interface SubscriptionState {
  subscriptions: Subscription[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  deleteModal: DeleteModalState;
  resultModal: ResultModalState;

  loadSubscriptions: (forceRefresh?: boolean) => Promise<void>;
  handleRefresh: () => Promise<void>;
  openDeleteModal: (subscription: Subscription) => void;
  closeDeleteModal: () => void;
  confirmDeleteSubscription: () => Promise<void>;
  closeResultModal: () => void;
}

export const useSubscriptionStore = create<SubscriptionState>((set, get) => ({
  subscriptions: [],
  loading: true,
  refreshing: false,
  error: null,
  deleteModal: { visible: false, subscription: null },
  resultModal: { visible: false, type: "success", message: "" },

  loadSubscriptions: async (forceRefresh = false) => {
    try {
      set({ loading: true, error: null });
      const response = await getSubscriptions(forceRefresh);

      if (response.success && response.data) {
        set({ subscriptions: response.data });
      } else {
        set({
          error: response.error || "구독 목록을 불러오는데 실패했습니다",
        });
      }
    } catch (err) {
      console.error("구독 목록 조회 오류:", err);
      set({ error: "구독 목록을 불러오는데 실패했습니다" });
    } finally {
      set({ loading: false });
    }
  },

  handleRefresh: async () => {
    set({ refreshing: true });
    await get().loadSubscriptions(true);
    set({ refreshing: false });
  },

  openDeleteModal: (subscription) => {
    set({ deleteModal: { visible: true, subscription } });
  },

  closeDeleteModal: () => {
    set({ deleteModal: { visible: false, subscription: null } });
  },

  confirmDeleteSubscription: async () => {
    const { deleteModal } = get();
    if (!deleteModal.subscription) return;

    try {
      set({ loading: true });
      get().closeDeleteModal();

      const response = await deleteSubscriptionService(deleteModal.subscription.id);

      if (!response.success) {
        set({
          resultModal: {
            visible: true,
            type: "error",
            message: "subscription.deleteError",
          },
        });
        return;
      }

      void syncReminders({ force: true });
      await get().loadSubscriptions();
      set({
        resultModal: {
          visible: true,
          type: "success",
          message: "subscription.deleteSuccess",
        },
      });
    } catch (error) {
      console.error("구독 삭제 오류:", error);
      set({
        resultModal: {
          visible: true,
          type: "error",
          message: "subscription.deleteError",
        },
      });
    } finally {
      set({ loading: false });
    }
  },

  closeResultModal: () => {
    set((state) => ({
      resultModal: { ...state.resultModal, visible: false },
    }));
  },
}));
