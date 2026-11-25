/**
 * AI 촬영 횟수 및 광고 관리 전역 상태 (Zustand)
 * - 기존 AIPhotoProvider(Context)를 대체
 * - 선택적 구독(selector)으로 리렌더링 최적화
 * - StorageCache + RewardedAdService 싱글톤 연동
 */
import { create } from "zustand";
import StorageCache from "../services/storageCache";
import RewardedAdService, { AdState } from "../services/rewardedAdService";
import { STORAGE_KEYS } from "../constants/storageKeys";

// 저장소 키
const AI_PHOTO_COUNT_KEY = STORAGE_KEYS.AI_PHOTO_COUNT;
const AD_REWARD_COUNT_KEY = STORAGE_KEYS.AD_REWARD_COUNT;
const AD_REWARD_DATE_KEY = STORAGE_KEYS.AD_REWARD_DATE;
const LAST_RESET_DATE_KEY = STORAGE_KEYS.LAST_RESET_DATE;

// 상수
const MAX_AI_PHOTO_COUNT = 3;
const MAX_DAILY_AD_REWARDS = 3;
const WEEKLY_RESET_DAYS = 7;

interface AIPhotoState {
  // AI 촬영 횟수
  count: number;
  maxCount: number;
  hasRemainingCount: boolean;
  isLoading: boolean;

  // 광고 시청 제한
  dailyAdCount: number;
  maxDailyAdCount: number;
  canWatchAd: boolean;

  /** 마지막 주간 충전 날짜 (YYYY-MM-DD). 다음 충전일 안내용. 불러오기 전에는 null */
  lastResetDate: string | null;

  // 광고 상태
  isAdLoaded: boolean;
  isAdLoading: boolean;

  // 액션
  initialize: () => Promise<void>;
  decrementCount: () => Promise<boolean>;
  incrementCount: () => Promise<void>;
  resetCount: () => Promise<void>;
  showAd: (onReward: () => void) => Promise<boolean>;
}

const getTodayString = (): string => {
  return new Date().toISOString().split("T")[0];
};

const isWeeklyResetNeeded = (lastResetDate: string | null): boolean => {
  if (!lastResetDate) return true;

  const lastReset = new Date(lastResetDate);
  const today = new Date();
  const diffTime = today.getTime() - lastReset.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  return diffDays >= WEEKLY_RESET_DAYS;
};

export const useAIPhotoStore = create<AIPhotoState>((set, get) => {
  // 싱글톤 인스턴스
  const storageCache = StorageCache.getInstance();
  const adService = RewardedAdService.getInstance();

  // 광고 서비스 상태 구독
  adService.subscribe((adState: AdState) => {
    set({ isAdLoaded: adState.isLoaded, isAdLoading: adState.isLoading });
  });

  const initialAdState = adService.getState();

  return {
    count: MAX_AI_PHOTO_COUNT,
    maxCount: MAX_AI_PHOTO_COUNT,
    hasRemainingCount: true,
    isLoading: true,
    dailyAdCount: 0,
    maxDailyAdCount: MAX_DAILY_AD_REWARDS,
    canWatchAd: true,
    lastResetDate: null,
    isAdLoaded: initialAdState.isLoaded,
    isAdLoading: initialAdState.isLoading,

    initialize: async () => {
      try {
        const keys = [
          AI_PHOTO_COUNT_KEY,
          AD_REWARD_COUNT_KEY,
          AD_REWARD_DATE_KEY,
          LAST_RESET_DATE_KEY,
        ];
        const values = await storageCache.getMultiple(keys);

        const today = getTodayString();
        const lastResetDate = values.get(LAST_RESET_DATE_KEY) ?? null;

        // 일주일 자동 충전 체크
        if (isWeeklyResetNeeded(lastResetDate)) {
          await storageCache.setMultiple([
            [AI_PHOTO_COUNT_KEY, MAX_AI_PHOTO_COUNT.toString()],
            [LAST_RESET_DATE_KEY, today],
          ]);
          set({
            count: MAX_AI_PHOTO_COUNT,
            hasRemainingCount: true,
            lastResetDate: today,
          });
        } else {
          set({ lastResetDate });
          const savedCount = values.get(AI_PHOTO_COUNT_KEY);
          if (savedCount !== null && savedCount !== undefined) {
            const parsed = parseInt(savedCount, 10);
            set({ count: parsed, hasRemainingCount: parsed > 0 });
          } else {
            await storageCache.setMultiple([
              [AI_PHOTO_COUNT_KEY, MAX_AI_PHOTO_COUNT.toString()],
              [LAST_RESET_DATE_KEY, today],
            ]);
            set({ lastResetDate: today });
          }
        }

        // 광고 시청 횟수 설정
        const savedDate = values.get(AD_REWARD_DATE_KEY);
        const savedAdCount = values.get(AD_REWARD_COUNT_KEY);

        if (savedDate !== today) {
          await storageCache.setMultiple([
            [AD_REWARD_DATE_KEY, today],
            [AD_REWARD_COUNT_KEY, "0"],
          ]);
          set({ dailyAdCount: 0, canWatchAd: true });
        } else {
          const adCount = savedAdCount ? parseInt(savedAdCount, 10) : 0;
          set({
            dailyAdCount: adCount,
            canWatchAd: adCount < MAX_DAILY_AD_REWARDS,
          });
        }
      } catch (error) {
        console.error("[AIPhotoStore] 초기 데이터 로드 오류:", error);
      } finally {
        set({ isLoading: false });
      }
    },

    decrementCount: async () => {
      if (__DEV__) {
        console.log("[DEV] AI 촬영 횟수 감소 스킵 (개발 모드)");
        return true;
      }

      const { count } = get();
      if (count <= 0) return false;

      try {
        const newCount = count - 1;
        await storageCache.set(AI_PHOTO_COUNT_KEY, newCount.toString());
        set({
          count: newCount,
          hasRemainingCount: newCount > 0,
        });
        return true;
      } catch (error) {
        console.error("[AIPhotoStore] 촬영 횟수 감소 오류:", error);
        return false;
      }
    },

    incrementCount: async () => {
      try {
        const { count, dailyAdCount } = get();
        const newCount = Math.min(count + 1, MAX_AI_PHOTO_COUNT);
        const today = getTodayString();
        const newAdCount = Math.min(dailyAdCount + 1, MAX_DAILY_AD_REWARDS);

        await storageCache.setMultiple([
          [AI_PHOTO_COUNT_KEY, newCount.toString()],
          [AD_REWARD_DATE_KEY, today],
          [AD_REWARD_COUNT_KEY, newAdCount.toString()],
        ]);

        set({
          count: newCount,
          hasRemainingCount: newCount > 0,
          dailyAdCount: newAdCount,
          canWatchAd: newAdCount < MAX_DAILY_AD_REWARDS,
        });
      } catch (error) {
        console.error("[AIPhotoStore] 촬영 횟수 증가 오류:", error);
      }
    },

    resetCount: async () => {
      try {
        await storageCache.set(
          AI_PHOTO_COUNT_KEY,
          MAX_AI_PHOTO_COUNT.toString(),
        );
        set({
          count: MAX_AI_PHOTO_COUNT,
          hasRemainingCount: true,
        });
      } catch (error) {
        console.error("[AIPhotoStore] 촬영 횟수 초기화 오류:", error);
      }
    },

    showAd: async (onReward) => {
      return adService.showAd(onReward);
    },
  };
});
