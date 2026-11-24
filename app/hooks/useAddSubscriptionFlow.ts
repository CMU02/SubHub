// 구독 추가 흐름 (홈·분석 공용): 추가 방법 시트 → AI 사진 촬영(남은 횟수가 없으면 광고 충전 모달) 또는 직접 입력
// 홈 로직에 있던 처리를 그대로 옮겨 두 화면이 같은 흐름을 씀
import { useRef, useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { DetailStackList, TabStackNavigationProp } from "../navigations/types";
import { useAIPhotoStore } from "../stores/useAIPhotoStore";
import { useTranslation } from "./useTranslation";

export interface AddSubscriptionFlow {
  showAddMethodSheet: boolean;
  /** 추가 방법 시트를 엶 */
  openAddMethodSheet: () => void;
  closeAddMethodSheet: () => void;
  /** 시트의 [AI 사진 촬영] */
  handleSelectCamera: () => void;
  /** 시트의 [직접 입력] */
  handleSelectManual: () => void;
  /** 시트가 완전히 내려간 뒤: 고른 방법(사진 촬영·직접 입력·광고 충전 모달)으로 넘어감 */
  onAddMethodSheetClosed: () => void;

  // AI 촬영 횟수·광고 충전 모달
  aiPhotoCount: number;
  aiPhotoMaxCount: number;
  showLimitModal: boolean;
  closeLimitModal: () => void;
  watchAdAndNavigate: () => Promise<void>;
  modalManualInput: () => void;
  isAdLoading: boolean;
  canWatchAd: boolean;
  dailyAdCount: number;
  maxDailyAdCount: number;
}

// 개발 빌드: 앱을 켤 때 추가 방법 시트를 열어 보는 스위치 (screens/add-subscription/devSample.ts)
const devMethodSheetAtLaunch = (): boolean =>
  __DEV__ ? require("../screens/add-subscription/devSample").takeMethodSheetAtLaunch() : false;

export function useAddSubscriptionFlow(): AddSubscriptionFlow {
  // 홈·분석 탭 스택의 첫 화면에서 씀. 사진 촬영·구독 추가는 루트 스택으로 올라가 탭 바를 가림
  const navigation = useNavigation<TabStackNavigationProp<DetailStackList>>();
  const { t } = useTranslation();
  const [showAddMethodSheet, setShowAddMethodSheet] = useState<boolean>(devMethodSheetAtLaunch);
  const [showLimitModal, setShowLimitModal] = useState<boolean>(false);

  // 광고 시청 후 카메라 이동 플래그
  const shouldNavigateToCameraRef = useRef(false);

  // AI 촬영 Zustand store 사용 (전역 상태)
  const {
    count,
    maxCount,
    incrementCount,
    canWatchAd,
    dailyAdCount,
    maxDailyAdCount,
    isAdLoaded,
    isAdLoading,
    showAd,
  } = useAIPhotoStore();

  // 시트를 닫은 뒤 할 일. iOS는 시트(모달)가 내려가는 중에 다른 모달·시트를 띄우면 OS가 무시하므로
  // 시트가 완전히 내려간 뒤(onAddMethodSheetClosed)에 실행함
  const pendingRef = useRef<(() => void) | null>(null);
  const closeSheetThen = (action: () => void) => {
    pendingRef.current = action;
    setShowAddMethodSheet(false);
  };

  /**
   * [AI 사진 촬영] 선택 핸들러
   */
  const handleSelectCamera = () => {
    closeSheetThen(() => {
      if (!useAIPhotoStore.getState().hasRemainingCount) {
        setShowLimitModal(true);
        return;
      }
      navigation.navigate("CameraCapture");
    });
  };

  /**
   * [직접 입력] 선택 핸들러
   */
  const handleSelectManual = () => {
    closeSheetThen(() => navigation.navigate("AddSubscription", {}));
  };

  const onAddMethodSheetClosed = () => {
    const action = pendingRef.current;
    pendingRef.current = null;
    action?.();
  };

  /**
   * 광고 시청 후 카메라 이동 핸들러
   */
  const watchAdAndNavigate = async () => {
    if (!canWatchAd) {
      Alert.alert(t("common.info"), t("aiPhoto.dailyAdLimitReached"));
      return;
    }

    if (!isAdLoaded) {
      Alert.alert(t("common.error"), t("aiPhoto.adLoadingError"));
      return;
    }

    // 카메라 이동 플래그 설정
    shouldNavigateToCameraRef.current = true;

    const success = await showAd(() => {
      // 보상 획득 시 촬영 횟수 증가
      incrementCount();

      // 카메라 이동 플래그가 설정되어 있으면 카메라로 이동
      if (shouldNavigateToCameraRef.current) {
        shouldNavigateToCameraRef.current = false;
        setShowLimitModal(false);
        setTimeout(() => {
          navigation.navigate("CameraCapture");
        }, 300);
      } else {
        Alert.alert(t("common.success"), t("aiPhoto.adRewardReceived"));
      }
    });

    if (!success) {
      shouldNavigateToCameraRef.current = false;
    }
  };

  /**
   * 모달에서 직접 입력 선택
   */
  const modalManualInput = () => {
    setShowLimitModal(false);
    navigation.navigate("AddSubscription", {});
  };

  return {
    showAddMethodSheet,
    openAddMethodSheet: () => setShowAddMethodSheet(true),
    closeAddMethodSheet: () => setShowAddMethodSheet(false),
    handleSelectCamera,
    handleSelectManual,
    onAddMethodSheetClosed,
    aiPhotoCount: count,
    aiPhotoMaxCount: maxCount,
    showLimitModal,
    closeLimitModal: () => setShowLimitModal(false),
    watchAdAndNavigate,
    modalManualInput,
    isAdLoading,
    canWatchAd,
    dailyAdCount,
    maxDailyAdCount,
  };
}
