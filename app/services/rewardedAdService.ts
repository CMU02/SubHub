/**
 * 보상형 전면 광고 싱글톤 서비스
 * - 앱 전체에서 단일 광고 인스턴스 관리
 * - 중복 로드 방지 및 메모리 최적화
 */
import {
  RewardedInterstitialAd,
  RewardedAdEventType,
  AdEventType,
  TestIds,
} from "react-native-google-mobile-ads";
import { Platform } from "react-native";
import AdsConsentService from "./adsConsentService";

// 광고 단위 ID는 플랫폼(AdMob 앱)마다 다름
const AD_UNIT_ID = __DEV__
  ? TestIds.REWARDED_INTERSTITIAL
  : (Platform.select({
      ios: "ca-app-pub-8997458763895605/1413424407",
      android: "ca-app-pub-8997458763895605/8374136775",
    }) as string);

type RewardCallback = () => void;

class RewardedAdService {
  private static instance: RewardedAdService | null = null;
  private ad: RewardedInterstitialAd | null = null;
  private isLoaded: boolean = false;
  private isLoading: boolean = false;
  private rewardCallback: RewardCallback | null = null;
  private listeners: Set<(state: AdState) => void> = new Set();
  private unsubscribers: (() => void)[] = [];

  private constructor() {
    this.setupAd();
  }

  /**
   * 싱글톤 인스턴스 반환
   */
  static getInstance(): RewardedAdService {
    if (!RewardedAdService.instance) {
      RewardedAdService.instance = new RewardedAdService();
    }
    return RewardedAdService.instance;
  }

  /**
   * 광고 인스턴스 설정 및 이벤트 리스너 등록
   */
  private setupAd(): void {
    // 기존 리스너 정리
    this.cleanup();

    this.ad = RewardedInterstitialAd.createForAdRequest(AD_UNIT_ID, {
      keywords: ["subscription", "management", "finance"],
    });

    // 광고 로드 완료
    const unsubscribeLoaded = this.ad.addAdEventListener(
      RewardedAdEventType.LOADED,
      () => {
        this.isLoaded = true;
        this.isLoading = false;
        this.notifyListeners();
        if (__DEV__) {
          console.log("[RewardedAdService] 광고 로드 완료");
        }
      },
    );

    // 보상 획득
    const unsubscribeEarned = this.ad.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      (reward) => {
        if (__DEV__) {
          console.log("[RewardedAdService] 보상 획득:", reward);
        }
        if (this.rewardCallback) {
          this.rewardCallback();
          this.rewardCallback = null;
        }
      },
    );

    // 광고 닫힘
    const unsubscribeClosed = this.ad.addAdEventListener(
      AdEventType.CLOSED,
      () => {
        this.isLoaded = false;
        this.notifyListeners();
        // 광고 닫힌 후 새 광고 로드
        setTimeout(() => this.loadAd(), 1000);
      },
    );

    // 로드 실패
    const unsubscribeError = this.ad.addAdEventListener(
      AdEventType.ERROR,
      (error) => {
        console.error("[RewardedAdService] 광고 오류:", error);
        this.isLoading = false;
        this.isLoaded = false;
        this.notifyListeners();
      },
    );

    this.unsubscribers = [
      unsubscribeLoaded,
      unsubscribeEarned,
      unsubscribeClosed,
      unsubscribeError,
    ];

    // 초기 로드: 광고 동의(UMP) 완료 후 광고 요청이 허용되면 로드
    if (AdsConsentService.canRequestAds()) {
      this.loadAd();
    } else {
      const unsubscribeConsent = AdsConsentService.subscribe((canRequest) => {
        if (canRequest) {
          unsubscribeConsent();
          this.loadAd();
        }
      });
    }
  }

  /**
   * 광고 로드
   */
  loadAd(): void {
    if (!this.ad || this.isLoading || this.isLoaded) return;
    if (!AdsConsentService.canRequestAds()) return;

    this.isLoading = true;
    this.notifyListeners();
    this.ad.load();
  }

  /**
   * 광고 표시
   */
  async showAd(onReward: RewardCallback): Promise<boolean> {
    if (!this.ad || !this.isLoaded) {
      return false;
    }

    this.rewardCallback = onReward;

    try {
      await this.ad.show();
      return true;
    } catch (error) {
      console.error("[RewardedAdService] 광고 표시 오류:", error);
      this.rewardCallback = null;
      return false;
    }
  }

  /**
   * 현재 상태 반환
   */
  getState(): AdState {
    return {
      isLoaded: this.isLoaded,
      isLoading: this.isLoading,
    };
  }

  /**
   * 상태 변경 리스너 등록
   */
  subscribe(listener: (state: AdState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * 모든 리스너에게 상태 변경 알림
   */
  private notifyListeners(): void {
    const state = this.getState();
    this.listeners.forEach((listener) => listener(state));
  }

  /**
   * 리소스 정리
   */
  private cleanup(): void {
    this.unsubscribers.forEach((unsub) => unsub());
    this.unsubscribers = [];
  }
}

export interface AdState {
  isLoaded: boolean;
  isLoading: boolean;
}

export default RewardedAdService;
