/**
 * AI 촬영 횟수 및 광고 관리 Context Provider
 * - 앱 전체에서 단일 상태 관리
 * - 광고 싱글톤 서비스 연동
 * - AsyncStorage 캐싱으로 성능 최적화
 */
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import RewardedAdService, { AdState } from "../services/rewardedAdService";

// AsyncStorage 키
const AI_PHOTO_COUNT_KEY = "@subhub_ai_photo_count";
const AD_REWARD_COUNT_KEY = "@subhub_ad_reward_count";
const AD_REWARD_DATE_KEY = "@subhub_ad_reward_date";

// 상수
const MAX_AI_PHOTO_COUNT = 6;
const MAX_DAILY_AD_REWARDS = 3;

interface AIPhotoContextValue {
  // AI 촬영 횟수
  count: number;
  maxCount: number;
  hasRemainingCount: boolean;
  isLoading: boolean;
  decrementCount: () => Promise<boolean>;
  incrementCount: () => Promise<void>;
  resetCount: () => Promise<void>;
  // 광고 시청 제한
  dailyAdCount: number;
  maxDailyAdCount: number;
  canWatchAd: boolean;
  // 광고 상태
  isAdLoaded: boolean;
  isAdLoading: boolean;
  showAd: (onReward: () => void) => Promise<boolean>;
}

const AIPhotoContext = createContext<AIPhotoContextValue | null>(null);

interface AIPhotoProviderProps {
  children: ReactNode;
}

export function AIPhotoProvider({ children }: AIPhotoProviderProps) {
  // AI 촬영 횟수 상태
  const [count, setCount] = useState<number>(MAX_AI_PHOTO_COUNT);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // 광고 시청 제한 상태
  const [dailyAdCount, setDailyAdCount] = useState<number>(0);

  // 광고 서비스 상태
  const [adState, setAdState] = useState<AdState>({
    isLoaded: false,
    isLoading: false,
  });

  // 광고 서비스 인스턴스
  const adService = RewardedAdService.getInstance();

  /**
   * 오늘 날짜를 YYYY-MM-DD 형식으로 반환
   */
  const getTodayString = (): string => {
    return new Date().toISOString().split("T")[0];
  };

  /**
   * 초기 데이터 로드
   */
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // AI 촬영 횟수 로드
        const savedCount = await AsyncStorage.getItem(AI_PHOTO_COUNT_KEY);
        if (savedCount !== null) {
          setCount(parseInt(savedCount, 10));
        } else {
          await AsyncStorage.setItem(
            AI_PHOTO_COUNT_KEY,
            MAX_AI_PHOTO_COUNT.toString(),
          );
        }

        // 광고 시청 횟수 로드
        const today = getTodayString();
        const savedDate = await AsyncStorage.getItem(AD_REWARD_DATE_KEY);
        const savedAdCount = await AsyncStorage.getItem(AD_REWARD_COUNT_KEY);

        if (savedDate !== today) {
          // 날짜가 다르면 초기화
          await AsyncStorage.setItem(AD_REWARD_DATE_KEY, today);
          await AsyncStorage.setItem(AD_REWARD_COUNT_KEY, "0");
          setDailyAdCount(0);
        } else {
          setDailyAdCount(savedAdCount ? parseInt(savedAdCount, 10) : 0);
        }
      } catch (error) {
        console.error("[AIPhotoProvider] 초기 데이터 로드 오류:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialData();
  }, []);

  /**
   * 광고 서비스 상태 구독
   */
  useEffect(() => {
    // 초기 상태 설정
    setAdState(adService.getState());

    // 상태 변경 구독
    const unsubscribe = adService.subscribe((state) => {
      setAdState(state);
    });

    return unsubscribe;
  }, [adService]);

  /**
   * 촬영 횟수 감소
   */
  const decrementCount = useCallback(async (): Promise<boolean> => {
    if (__DEV__) {
      console.log("[DEV] AI 촬영 횟수 감소 스킵 (개발 모드)");
      return true;
    }

    if (count <= 0) return false;

    try {
      const newCount = count - 1;
      await AsyncStorage.setItem(AI_PHOTO_COUNT_KEY, newCount.toString());
      setCount(newCount);
      return true;
    } catch (error) {
      console.error("[AIPhotoProvider] 촬영 횟수 감소 오류:", error);
      return false;
    }
  }, [count]);

  /**
   * 촬영 횟수 증가 (광고 보상)
   */
  const incrementCount = useCallback(async (): Promise<void> => {
    try {
      // 촬영 횟수 증가
      const newCount = Math.min(count + 1, MAX_AI_PHOTO_COUNT);
      await AsyncStorage.setItem(AI_PHOTO_COUNT_KEY, newCount.toString());
      setCount(newCount);

      // 일일 광고 시청 횟수 증가
      const today = getTodayString();
      const newAdCount = Math.min(dailyAdCount + 1, MAX_DAILY_AD_REWARDS);
      await AsyncStorage.setItem(AD_REWARD_DATE_KEY, today);
      await AsyncStorage.setItem(AD_REWARD_COUNT_KEY, newAdCount.toString());
      setDailyAdCount(newAdCount);

      if (__DEV__) {
        console.log(
          `[AIPhotoProvider] 촬영 횟수: ${newCount}, 광고 시청: ${newAdCount}`,
        );
      }
    } catch (error) {
      console.error("[AIPhotoProvider] 촬영 횟수 증가 오류:", error);
    }
  }, [count, dailyAdCount]);

  /**
   * 촬영 횟수 초기화
   */
  const resetCount = useCallback(async (): Promise<void> => {
    try {
      await AsyncStorage.setItem(
        AI_PHOTO_COUNT_KEY,
        MAX_AI_PHOTO_COUNT.toString(),
      );
      setCount(MAX_AI_PHOTO_COUNT);
    } catch (error) {
      console.error("[AIPhotoProvider] 촬영 횟수 초기화 오류:", error);
    }
  }, []);

  /**
   * 광고 표시
   */
  const showAd = useCallback(
    async (onReward: () => void): Promise<boolean> => {
      return adService.showAd(onReward);
    },
    [adService],
  );

  const value: AIPhotoContextValue = {
    count,
    maxCount: MAX_AI_PHOTO_COUNT,
    hasRemainingCount: count > 0,
    isLoading,
    decrementCount,
    incrementCount,
    resetCount,
    dailyAdCount,
    maxDailyAdCount: MAX_DAILY_AD_REWARDS,
    canWatchAd: dailyAdCount < MAX_DAILY_AD_REWARDS,
    isAdLoaded: adState.isLoaded,
    isAdLoading: adState.isLoading,
    showAd,
  };

  return (
    <AIPhotoContext.Provider value={value}>{children}</AIPhotoContext.Provider>
  );
}

/**
 * AI 촬영 Context 사용 훅
 */
export function useAIPhoto(): AIPhotoContextValue {
  const context = useContext(AIPhotoContext);
  if (!context) {
    throw new Error("useAIPhoto must be used within AIPhotoProvider");
  }
  return context;
}
