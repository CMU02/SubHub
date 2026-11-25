/**
 * 설정 전역 상태 관리 (Zustand)
 * - 닉네임, 표시 통화 등 사용자 설정을 전역으로 관리
 * - AsyncStorage 직접 접근 패턴을 개선
 * - 표시 통화는 앱을 켤 때(App.tsx) 한 번 읽고, 바꾸면 이 스토어를 보는 모든 화면이 다시 그려짐
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { STORAGE_KEYS } from "../constants/storageKeys";
import {
  DEFAULT_DISPLAY_CURRENCY,
  type DisplayCurrency,
  parseDisplayCurrency,
} from "../domain/money";

const NICKNAME_KEY = STORAGE_KEYS.NICKNAME;
const CURRENCY_KEY = STORAGE_KEYS.CURRENCY_PREFERENCE;

// 개발 빌드: 저장소를 건드리지 않고 표시 통화를 덮어써 보는 스위치 (screens/settings/devSample.ts). 릴리스에서는 항상 null
const DEV_DISPLAY_CURRENCY: DisplayCurrency | null = __DEV__
  ? require("../screens/settings/devSample").DEV_DISPLAY_CURRENCY
  : null;

interface SettingsState {
  nickname: string;
  /** 합계·환산 줄을 보여 줄 통화 (설정 → 통화). 저장된 값이 없으면 원화 */
  displayCurrency: DisplayCurrency;
  /** 저장된 표시 통화를 읽었는지 (그 전에는 합계를 원화로 잠깐 보여 주지 않게 기다림) */
  displayCurrencyLoaded: boolean;

  loadNickname: () => Promise<void>;
  saveNickname: (nickname: string) => Promise<void>;
  loadDisplayCurrency: () => Promise<void>;
  saveDisplayCurrency: (currency: DisplayCurrency) => Promise<void>;
  /** 메모리 값만 처음 상태로 (모든 데이터 삭제 뒤. 저장소 키는 따로 지움) */
  reset: () => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  nickname: "",
  displayCurrency: DEV_DISPLAY_CURRENCY ?? DEFAULT_DISPLAY_CURRENCY,
  displayCurrencyLoaded: DEV_DISPLAY_CURRENCY != null,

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

  loadDisplayCurrency: async () => {
    // 개발 덮어쓰기 중에는 저장된 값을 읽지 않음
    if (DEV_DISPLAY_CURRENCY != null) return;
    try {
      const saved = await AsyncStorage.getItem(CURRENCY_KEY);
      set({ displayCurrency: parseDisplayCurrency(saved) });
    } catch (error) {
      console.error("통화 설정 불러오기 오류:", error);
    } finally {
      set({ displayCurrencyLoaded: true });
    }
  },

  saveDisplayCurrency: async (currency: DisplayCurrency) => {
    // 화면은 바로 바꾸고 저장은 뒤에서 (실패하면 이전 값으로 되돌리고 예외를 올림)
    const previous = useSettingsStore.getState().displayCurrency;
    set({ displayCurrency: currency, displayCurrencyLoaded: true });
    // 개발 덮어쓰기 중에는 메모리에서만 바꿈 (샘플 코드는 저장소에 쓰지 않음)
    if (DEV_DISPLAY_CURRENCY != null) return;
    try {
      await AsyncStorage.setItem(CURRENCY_KEY, currency);
    } catch (error) {
      set({ displayCurrency: previous });
      console.error("통화 설정 저장 오류:", error);
      throw error;
    }
  },

  reset: () => set({ nickname: "", displayCurrency: DEFAULT_DISPLAY_CURRENCY }),
}));

/** 지금 표시 통화와 불러오기 완료 여부 */
export const useDisplayCurrency = (): { displayCurrency: DisplayCurrency; loaded: boolean } => {
  const displayCurrency = useSettingsStore((s) => s.displayCurrency);
  const loaded = useSettingsStore((s) => s.displayCurrencyLoaded);
  return { displayCurrency, loaded };
};
