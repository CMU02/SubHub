import { useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAdRewardLimit } from "./useAdRewardLimit";

const AI_PHOTO_COUNT_KEY = "@subhub_ai_photo_count";
const MAX_AI_PHOTO_COUNT = 6;

interface UseAIPhotoCountReturn {
  count: number;
  maxCount: number;
  isLoading: boolean;
  decrementCount: () => Promise<boolean>;
  incrementCount: () => Promise<void>;
  resetCount: () => Promise<void>;
  hasRemainingCount: boolean;
  // 광고 시청 제한 관련
  dailyAdCount: number;
  maxDailyAdCount: number;
  canWatchAd: boolean;
  isAdLimitLoading: boolean;
}

/**
 * AI 사진 촬영 횟수 관리 hook
 * - 최대 6회까지 사용 가능
 * - 일일 광고 시청 제한 (최대 3회)
 * - AsyncStorage에 저장하여 앱 재시작 후에도 유지
 */
export function useAIPhotoCount(): UseAIPhotoCountReturn {
  const [count, setCount] = useState<number>(MAX_AI_PHOTO_COUNT);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // 광고 시청 제한 훅 사용
  const {
    dailyCount: dailyAdCount,
    maxDailyCount: maxDailyAdCount,
    canWatchAd,
    isLoading: isAdLimitLoading,
    incrementDailyCount,
  } = useAdRewardLimit();

  // 초기 로드
  useEffect(() => {
    loadCount();
  }, []);

  const loadCount = async () => {
    try {
      const savedCount = await AsyncStorage.getItem(AI_PHOTO_COUNT_KEY);
      if (savedCount !== null) {
        setCount(parseInt(savedCount, 10));
      } else {
        // 처음 사용 시 최대값으로 초기화
        await AsyncStorage.setItem(
          AI_PHOTO_COUNT_KEY,
          MAX_AI_PHOTO_COUNT.toString()
        );
        setCount(MAX_AI_PHOTO_COUNT);
      }
    } catch (error) {
      console.error("AI 촬영 횟수 로드 오류:", error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 촬영 횟수 감소
   * @returns 감소 성공 여부
   */
  const decrementCount = useCallback(async (): Promise<boolean> => {
    // 개발 모드에서는 감소하지 않음
    if (__DEV__) {
      console.log("[DEV] AI 촬영 횟수 감소 스킵 (개발 모드)");
      return true;
    }

    if (count <= 0) {
      return false;
    }

    try {
      const newCount = count - 1;
      await AsyncStorage.setItem(AI_PHOTO_COUNT_KEY, newCount.toString());
      setCount(newCount);
      return true;
    } catch (error) {
      console.error("AI 촬영 횟수 감소 오류:", error);
      return false;
    }
  }, [count]);

  /**
   * 촬영 횟수 증가 (광고 시청 보상)
   * 일일 광고 시청 제한도 함께 증가
   */
  const incrementCount = useCallback(async (): Promise<void> => {
    try {
      const newCount = Math.min(count + 1, MAX_AI_PHOTO_COUNT);
      await AsyncStorage.setItem(AI_PHOTO_COUNT_KEY, newCount.toString());
      setCount(newCount);

      // 일일 광고 시청 횟수도 증가
      await incrementDailyCount();

      if (__DEV__) {
        console.log(
          `[AIPhotoCount] 촬영 횟수 증가: ${newCount}/${MAX_AI_PHOTO_COUNT}`
        );
      }
    } catch (error) {
      console.error("AI 촬영 횟수 증가 오류:", error);
    }
  }, [count, incrementDailyCount]);

  /**
   * 촬영 횟수 초기화 (최대값으로)
   */
  const resetCount = useCallback(async (): Promise<void> => {
    try {
      await AsyncStorage.setItem(
        AI_PHOTO_COUNT_KEY,
        MAX_AI_PHOTO_COUNT.toString()
      );
      setCount(MAX_AI_PHOTO_COUNT);
    } catch (error) {
      console.error("AI 촬영 횟수 초기화 오류:", error);
    }
  }, []);

  return {
    count,
    maxCount: MAX_AI_PHOTO_COUNT,
    isLoading,
    decrementCount,
    incrementCount,
    resetCount,
    hasRemainingCount: count > 0,
    // 광고 시청 제한 관련
    dailyAdCount,
    maxDailyAdCount,
    canWatchAd,
    isAdLimitLoading,
  };
}
