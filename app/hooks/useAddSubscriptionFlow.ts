// 구독 추가 흐름 (iOS 하단 탭·홈·분석 공용): 추가 방법(iOS 탭 메뉴·Android FAB 메뉴·시트) → AI 사진 촬영(남은 횟수가 없으면 AI 촬영 횟수 소진 시트), 직접 입력 또는 인기 서비스 목록
// 홈 로직에 있던 처리를 그대로 옮겨 두 화면이 같은 흐름을 씀

import { useNavigation } from "@react-navigation/native";
import { useCallback, useRef, useState } from "react";
import { Alert } from "react-native";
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
  /** 시트의 [인기 서비스에서 고르기] */
  handleSelectPreset: () => void;
  /**
   * 모달이 아닌 메뉴(iOS 탭 메뉴·Android FAB 메뉴)용: 내려가기를 기다리지 않고 메뉴를 닫으며 바로 실행.
   * 한 번 열린 동안 한 번만 실행해, 연달아 눌러도 화면이 두 번 열리지 않음
   */
  chooseFromMenu: (select: () => void) => () => void;
  /** 시트가 완전히 내려간 뒤: 고른 방법(사진 촬영·직접 입력·인기 서비스 목록·광고 충전 모달)으로 넘어감 */
  onAddMethodSheetClosed: () => void;

  // AI 촬영 횟수·횟수 소진 시트(광고 보고 1회 더 촬영)
  aiPhotoCount: number;
  aiPhotoMaxCount: number;
  showLimitModal: boolean;
  closeLimitModal: () => void;
  /** 횟수 소진 시트가 완전히 내려간 뒤: 고른 행동(사진 촬영·직접 입력)으로 넘어감 */
  onLimitSheetClosed: () => void;
  watchAdAndNavigate: () => Promise<void>;
  modalManualInput: () => void;
  isAdLoading: boolean;
  canWatchAd: boolean;
  dailyAdCount: number;
  maxDailyAdCount: number;
  /** 다음 주간 충전일 (모르면 null) */
  nextResetDate: Date | null;
}

// 주간 충전 간격 (stores/useAIPhotoStore.ts의 WEEKLY_RESET_DAYS와 같음)
const WEEKLY_RESET_DAYS = 7;

/** 마지막 충전일(YYYY-MM-DD) + 7일. 날짜를 읽지 못하면 null */
export const nextResetDateOf = (lastResetDate: string | null): Date | null => {
  const m = lastResetDate ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(lastResetDate) : null;
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + WEEKLY_RESET_DAYS);
};

// 개발 빌드: 앱을 켤 때 AI 촬영 횟수 소진 시트를 열어 보는 스위치 (screens/camera-capture/devSample.ts)
const devLimitSheetAtLaunch = (): boolean =>
  __DEV__ ? require("../screens/camera-capture/devSample").takeLimitSheetAtLaunch() : false;

// 개발 빌드: 앱을 켤 때 추가 방법 시트를 열어 보는 스위치 (screens/add-subscription/devSample.ts)
const devMethodSheetAtLaunch = (): boolean =>
  __DEV__ ? require("../screens/add-subscription/devSample").takeMethodSheetAtLaunch() : false;

export function useAddSubscriptionFlow(): AddSubscriptionFlow {
  // 홈·분석 탭 스택의 첫 화면에서 씀. 사진 촬영·구독 추가는 루트 스택으로 올라가 탭 바를 가림
  const navigation = useNavigation<TabStackNavigationProp<DetailStackList>>();
  const { t } = useTranslation();
  const [showAddMethodSheet, setShowAddMethodSheet] = useState<boolean>(devMethodSheetAtLaunch);
  // 개발 스위치로 연 시트에서는 실제 광고를 띄우지 않음
  const [devLimitSheet] = useState<boolean>(devLimitSheetAtLaunch);
  const [showLimitModal, setShowLimitModal] = useState<boolean>(devLimitSheet);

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
    lastResetDate,
  } = useAIPhotoStore();

  // 시트를 닫은 뒤 할 일. iOS는 시트(모달)가 내려가는 중에 다른 모달·시트를 띄우면 OS가 무시하므로
  // 시트가 완전히 내려간 뒤(onAddMethodSheetClosed)에 실행함
  // 시트 없이 부른 경우(홈 빈 화면의 "AI 사진 촬영"·"직접 입력")에는 닫힐 시트가 없어 onAddMethodSheetClosed가
  // 오지 않으므로 바로 실행함
  const pendingRef = useRef<(() => void) | null>(null);
  const closeSheetThen = (action: () => void) => {
    if (!showAddMethodSheet) {
      action();
      return;
    }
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

  /**
   * [인기 서비스에서 고르기] 선택 핸들러: 추가 흐름을 목록 화면(PresetList)부터 엶
   */
  const handleSelectPreset = () => {
    closeSheetThen(() => navigation.navigate("AddSubscription", { entry: "preset" }));
  };

  const onAddMethodSheetClosed = () => {
    const action = pendingRef.current;
    pendingRef.current = null;
    action?.();
  };

  const closeAddMethodSheet = useCallback(() => setShowAddMethodSheet(false), []);

  const menuUsedRef = useRef(false);
  const openAddMethodSheet = () => {
    menuUsedRef.current = false;
    setShowAddMethodSheet(true);
  };
  const chooseFromMenu = (select: () => void) => () => {
    if (menuUsedRef.current) return;
    menuUsedRef.current = true;
    select();
    onAddMethodSheetClosed();
  };

  // 횟수 소진 시트도 같은 이유로 완전히 내려간 뒤에 다음 화면을 띄움
  const limitPendingRef = useRef<(() => void) | null>(null);
  const closeLimitSheetThen = (action: () => void) => {
    limitPendingRef.current = action;
    setShowLimitModal(false);
  };
  const onLimitSheetClosed = () => {
    const action = limitPendingRef.current;
    limitPendingRef.current = null;
    action?.();
  };

  /**
   * [광고 보고 1회 더 촬영]: 보상형 광고를 보면 촬영 1회를 더하고 카메라로 이동
   */
  const watchAdAndNavigate = async () => {
    if (__DEV__ && devLimitSheet) return;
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

      // 카메라 이동 플래그가 설정되어 있으면 시트가 내려간 뒤 카메라로 이동
      if (shouldNavigateToCameraRef.current) {
        shouldNavigateToCameraRef.current = false;
        closeLimitSheetThen(() => navigation.navigate("CameraCapture"));
      } else {
        Alert.alert(t("common.success"), t("aiPhoto.adRewardReceived"));
      }
    });

    if (!success) {
      shouldNavigateToCameraRef.current = false;
    }
  };

  /**
   * 횟수 소진 시트에서 [직접 입력]
   */
  const modalManualInput = () => {
    closeLimitSheetThen(() => navigation.navigate("AddSubscription", {}));
  };

  return {
    showAddMethodSheet,
    openAddMethodSheet,
    closeAddMethodSheet,
    chooseFromMenu,
    handleSelectCamera,
    handleSelectManual,
    handleSelectPreset,
    onAddMethodSheetClosed,
    aiPhotoCount: count,
    aiPhotoMaxCount: maxCount,
    showLimitModal,
    closeLimitModal: () => closeLimitSheetThen(() => {}),
    onLimitSheetClosed,
    watchAdAndNavigate,
    modalManualInput,
    isAdLoading,
    canWatchAd,
    dailyAdCount,
    maxDailyAdCount,
    nextResetDate: nextResetDateOf(lastResetDate),
  };
}
