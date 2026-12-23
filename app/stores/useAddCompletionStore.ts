/**
 * 방금 추가한 구독 (DESIGN.md Payment Blocks → States)
 * - 구독을 저장하면 그 id를 남기고 홈으로 돌아감 → 홈이 그날 블록을 펼치고 "방금 추가"로 표시
 * - 홈에서 다른 화면·탭으로 떠나면(홈이 초점을 잃으면) 지움. 다시 돌아오면 평소 블록
 * - 저장소에 쓰지 않는 메모리 상태라 앱을 다시 켜면 사라짐
 */
import { create } from "zustand";

interface AddCompletionState {
  newSubscriptionId: string | null;
  markAdded: (subscriptionId: string) => void;
  clear: () => void;
}

export const useAddCompletionStore = create<AddCompletionState>((set, get) => ({
  newSubscriptionId: null,
  markAdded: (subscriptionId) => set({ newSubscriptionId: subscriptionId }),
  clear: () => {
    if (get().newSubscriptionId != null) set({ newSubscriptionId: null });
  },
}));
