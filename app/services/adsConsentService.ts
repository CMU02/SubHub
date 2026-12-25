/**
 * 광고 동의(UMP) 및 Google Mobile Ads 초기화 서비스
 * - EEA/영국(GDPR), 미국 규제 주(US state regulations) 사용자에게 AdMob 콘솔에 게시된 동의 메시지를 표시
 * - 동의 결과 canRequestAds 가 true 인 경우에만 SDK 초기화 및 광고 요청 허용
 * - 규제 지역이 아니면 메시지 없이 바로 광고 요청 가능 상태가 됨
 */
import mobileAds, {
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
} from "react-native-google-mobile-ads";

type AdsReadyListener = (canRequestAds: boolean) => void;

let canRequestAds = false;
/** 동의 확인이 끝났는지. 끝났는데 canRequestAds가 false면 이번 실행에서는 광고가 없음 */
let settled = false;
let privacyOptionsRequired = false;
let initializePromise: Promise<boolean> | null = null;
let sdkInitPromise: Promise<void> | null = null;
const listeners = new Set<AdsReadyListener>();

const notify = () => {
  for (const listener of listeners) listener(canRequestAds);
};

const updateFromConsentInfo = (info: {
  canRequestAds: boolean;
  privacyOptionsRequirementStatus: AdsConsentPrivacyOptionsRequirementStatus;
}) => {
  privacyOptionsRequired =
    info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
};

/**
 * 광고 SDK 초기화 (한 번만 실행)
 */
const startSdk = (): Promise<void> => {
  if (!sdkInitPromise) {
    sdkInitPromise = mobileAds()
      .initialize()
      .then((adapterStatuses) => {
        if (__DEV__) {
          console.log("[AdsConsent] AdMob 초기화 완료:", adapterStatuses);
        }
      })
      .catch((error) => {
        console.error("[AdsConsent] AdMob 초기화 실패:", error);
      });
  }
  return sdkInitPromise;
};

const markReady = async () => {
  await startSdk();
  if (!canRequestAds) {
    canRequestAds = true;
    notify();
  }
};

/**
 * 동의 정보 갱신 → 필요 시 동의 폼 표시 → 광고 요청 가능하면 SDK 초기화
 * 앱 시작 시 한 번 호출. 여러 번 호출해도 같은 Promise를 반환한다.
 */
const initialize = (): Promise<boolean> => {
  if (initializePromise) return initializePromise;

  initializePromise = (async () => {
    // 이전 세션에서 이미 동의를 받은 경우 폼 처리를 기다리지 않고 바로 광고 준비
    try {
      const previous = await AdsConsent.getConsentInfo();
      updateFromConsentInfo(previous);
      if (previous.canRequestAds) {
        await markReady();
      }
    } catch (error) {
      if (__DEV__) {
        console.log("[AdsConsent] 이전 동의 정보 조회 실패:", error);
      }
    }

    // 동의 정보 갱신 및 필요 시 동의 폼 표시
    try {
      await AdsConsent.gatherConsent();
    } catch (error) {
      // 네트워크 오류 등: 아래에서 마지막으로 알려진 동의 상태로 판단
      console.error("[AdsConsent] 동의 수집 실패:", error);
    }

    try {
      const info = await AdsConsent.getConsentInfo();
      updateFromConsentInfo(info);
      if (info.canRequestAds) {
        await markReady();
      }
    } catch (error) {
      console.error("[AdsConsent] 동의 정보 조회 실패:", error);
    }

    settled = true;
    notify();
    return canRequestAds;
  })();

  return initializePromise;
};

/**
 * 설정 화면의 "광고 개인정보 보호 옵션" 표시 여부
 * (EEA/영국, 미국 규제 주 사용자에게만 REQUIRED)
 */
const isPrivacyOptionsRequired = (): boolean => privacyOptionsRequired;

/**
 * 사용자가 동의를 변경할 수 있는 개인정보 보호 옵션 폼 표시
 */
const showPrivacyOptionsForm = async (): Promise<void> => {
  const info = await AdsConsent.showPrivacyOptionsForm();
  updateFromConsentInfo(info);
  if (info.canRequestAds) {
    await markReady();
  }
  notify();
};

const subscribe = (listener: AdsReadyListener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const AdsConsentService = {
  initialize,
  canRequestAds: () => canRequestAds,
  isSettled: () => settled,
  isPrivacyOptionsRequired,
  showPrivacyOptionsForm,
  subscribe,
};

export default AdsConsentService;
