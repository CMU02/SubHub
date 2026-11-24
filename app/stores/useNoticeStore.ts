/**
 * 잠깐 떴다 사라지는 확인 알림 (DESIGN.md Overlays → Notice iOS / Snackbar Android)
 * - "구독을 추가했어요"처럼 방금 한 일을 확인해 줄 때만 씀. 행동 버튼은 없음
 * - 화면은 components/v2/NoticeHost.tsx가 그림 (앱 맨 위에 한 번만 둠)
 * - 저장소에 쓰지 않는 메모리 상태
 */
import { create } from "zustand";

export interface NoticeItem {
  /** 같은 문구를 연달아 띄워도 다시 나타나도록 매번 바뀌는 값 */
  id: number;
  message: string;
}

interface NoticeState {
  current: NoticeItem | null;
  /** 알림을 띄움. 떠 있던 알림은 새 알림으로 바뀜 */
  show: (message: string) => void;
  hide: () => void;
}

let nextId = 1;

export const useNoticeStore = create<NoticeState>((set) => ({
  current: null,
  show: (message) => set({ current: { id: nextId++, message } }),
  hide: () => set({ current: null }),
}));

/** 화면에서 알림을 띄울 때 씀 */
export const showNotice = (message: string) => useNoticeStore.getState().show(message);
