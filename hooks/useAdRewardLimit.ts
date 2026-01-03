import { useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const AD_REWARD_COUNT_KEY = "@subhub_ad_reward_count";
const AD_REWARD_DATE_KEY = "@subhub_ad_reward_date";
const MAX_DAILY_AD_REWARDS = 3; // 일일 최대 광고 시청 횟수

interface UseAdRewardLimitReturn {
  dailyCount: number;
  maxDailyCount: number;
  canWatchAd: boolean;
  isLoading: boolean;
  incrementDailyCount: () => Promise<void>;
  resetDailyCount: () => Promise<void>;
}

/**
 * 일일 광고 시청 제한 관리 hook
 * - 하루에 최대 3회까지 광고 시청 가능
 * - 자정에 자동으로 초기화
 * - AsyncStorage에 저장하여 앱 재시작 후에도 유지
 */
export function useAdRewardLimit(): UseAdRewardLimitReturn {
  const [dailyCount, setDailyCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // 초기 로드
  useEffect(() => {
    loadDailyCount();
  }, []);

  /**
   * 오늘 날짜를 YYYY-MM-DD 형식으로 반환
   */
  const getTodayString = (): string => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  /**
   * 일일 광고 시청 횟수 로드
   */
  const loadDailyCount = async (): Promise<void> => {
    try {
      const today = getTodayString();
      const savedDate = await AsyncStorage.getItem(AD_REWARD_DATE_KEY);
      const savedCount = await AsyncStorage.getItem(AD_REWARD_COUNT_KEY);

      // 날짜가 다르면 카운트 초기화
      if (savedDate !== today) {
        await AsyncStorage.setItem(AD_REWARD_DATE_KEY, today);
        await AsyncStorage.setItem(AD_REWARD_COUNT_KEY, "0");
        setDailyCount(0);
      } else {
        // 같은 날이면 저장된 카운트 사용
        const count = savedCount ? parseInt(savedCount, 10) : 0;
        setDailyCount(count);
      }
    } catch (error) {
      console.error("일일 광고 시청 횟수 로드 오류:", error);
      setDailyCount(0);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 일일 광고 시청 횟수 증가
   */
  const incrementDailyCount = useCallback(async (): Promise<void> => {
    try {
      const today = getTodayString();
      const newCount = Math.min(dailyCount + 1, MAX_DAILY_AD_REWARDS);

      await AsyncStorage.setItem(AD_REWARD_DATE_KEY, today);
      await AsyncStorage.setItem(AD_REWARD_COUNT_KEY, newCount.toString());
      setDailyCount(newCount);

      if (__DEV__) {
        console.log(
          `[AdRewardLimit] 일일 광고 시청 횟수 증가: ${newCount}/${MAX_DAILY_AD_REWARDS}`
        );
      }
    } catch (error) {
      console.error("일일 광고 시청 횟수 증가 오류:", error);
    }
  }, [dailyCount]);

  /**
   * 일일 광고 시청 횟수 초기화 (테스트용)
   */
  const resetDailyCount = useCallback(async (): Promise<void> => {
    try {
      const today = getTodayString();
      await AsyncStorage.setItem(AD_REWARD_DATE_KEY, today);
      await AsyncStorage.setItem(AD_REWARD_COUNT_KEY, "0");
      setDailyCount(0);

      if (__DEV__) {
        console.log("[AdRewardLimit] 일일 광고 시청 횟수 초기화");
      }
    } catch (error) {
      console.error("일일 광고 시청 횟수 초기화 오류:", error);
    }
  }, []);

  return {
    dailyCount,
    maxDailyCount: MAX_DAILY_AD_REWARDS,
    canWatchAd: dailyCount < MAX_DAILY_AD_REWARDS,
    isLoading,
    incrementDailyCount,
    resetDailyCount,
  };
}
