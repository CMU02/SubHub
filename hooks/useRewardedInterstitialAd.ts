import { useState, useEffect, useCallback, useRef } from "react";
import {
  RewardedInterstitialAd,
  RewardedAdEventType,
  AdEventType,
  TestIds,
} from "react-native-google-mobile-ads";

// 광고 단위 ID (프로덕션에서는 실제 ID로 교체)
const AD_UNIT_ID = __DEV__
  ? TestIds.REWARDED_INTERSTITIAL
  : "ca-app-pub-8997458763895605/8374136775"; // TODO: 실제 광고 ID로 교체

interface UseRewardedInterstitialAdReturn {
  isLoaded: boolean;
  isLoading: boolean;
  showAd: () => Promise<boolean>;
  reloadAd: () => void;
}

/**
 * 보상형 전면 광고 hook
 * - 광고 로드 및 표시 관리
 * - 보상 콜백 처리
 */
export function useRewardedInterstitialAd(
  onRewardEarned: () => void
): UseRewardedInterstitialAdReturn {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const adRef = useRef<RewardedInterstitialAd | null>(null);
  const rewardCallbackRef = useRef(onRewardEarned);

  // 콜백 참조 업데이트
  useEffect(() => {
    rewardCallbackRef.current = onRewardEarned;
  }, [onRewardEarned]);

  // 광고 인스턴스 생성 및 이벤트 리스너 설정
  const setupAd = useCallback(() => {
    // 기존 광고 정리
    if (adRef.current) {
      adRef.current = null;
    }

    const ad = RewardedInterstitialAd.createForAdRequest(AD_UNIT_ID, {
      keywords: ["subscription", "management", "finance"],
    });

    // 광고 로드 완료 이벤트
    const unsubscribeLoaded = ad.addAdEventListener(
      RewardedAdEventType.LOADED,
      () => {
        setIsLoaded(true);
        setIsLoading(false);
      }
    );

    // 보상 획득 이벤트
    const unsubscribeEarned = ad.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      (reward) => {
        console.log("[RewardedAd] 보상 획득:", reward);
        rewardCallbackRef.current();
      }
    );

    // 광고 닫힘 이벤트
    const unsubscribeClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      setIsLoaded(false);
      // 광고 닫힌 후 새 광고 로드
      setTimeout(() => {
        loadAd();
      }, 1000);
    });

    // 광고 로드 실패 이벤트
    const unsubscribeError = ad.addAdEventListener(
      AdEventType.ERROR,
      (error) => {
        console.error("[RewardedAd] 광고 로드 오류:", error);
        setIsLoading(false);
        setIsLoaded(false);
      }
    );

    adRef.current = ad;

    return () => {
      unsubscribeLoaded();
      unsubscribeEarned();
      unsubscribeClosed();
      unsubscribeError();
    };
  }, []);

  // 광고 로드
  const loadAd = useCallback(() => {
    if (!adRef.current || isLoading) return;

    setIsLoading(true);
    adRef.current.load();
  }, [isLoading]);

  // 초기 설정
  useEffect(() => {
    const cleanup = setupAd();
    loadAd();

    return cleanup;
  }, [setupAd]);

  // 광고 표시
  const showAd = useCallback(async (): Promise<boolean> => {
    if (!adRef.current || !isLoaded) {
      return false;
    }

    try {
      await adRef.current.show();
      return true;
    } catch (error) {
      console.error("[RewardedAd] 광고 표시 오류:", error);
      return false;
    }
  }, [isLoaded]);

  // 광고 재로드
  const reloadAd = useCallback(() => {
    setupAd();
    loadAd();
  }, [setupAd, loadAd]);

  return {
    isLoaded,
    isLoading,
    showAd,
    reloadAd,
  };
}
