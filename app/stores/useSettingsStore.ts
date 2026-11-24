/**
 * 설정 전역 상태 관리 (Zustand)
 * - 닉네임 등 사용자 설정을 전역으로 관리
 * - AsyncStorage 직접 접근 패턴을 개선
 */
import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../constants/storageKeys";

const NICKNAME_KEY = STORAGE_KEYS.NICKNAME;

interface SettingsState {
  nickname: string;

  loadNickname: () => Promise<void>;
  saveNickname: (nickname: string) => Promise<void>;
  /** 메모리 값만 처음 상태로 (모든 데이터 삭제 뒤. 저장소 키는 따로 지움) */
  reset: () => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  nickname: "",

  loadNickname: async () => {
    try {
      const savedNickname = await AsyncStorage.getItem(NICKNAME_KEY);
      if (savedNickname) {
        set({ nickname: savedNickname });
      }
    } catch (error) {
      console.error("닉네임 불러오기 오류:", error);
    }
  },

  saveNickname: async (nickname: string) => {
    try {
      await AsyncStorage.setItem(NICKNAME_KEY, nickname);
      set({ nickname });
    } catch (error) {
      console.error("닉네임 저장 오류:", error);
      throw error;
    }
  },

  reset: () => set({ nickname: "" }),
}));
