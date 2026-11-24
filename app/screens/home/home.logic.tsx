import { useState, useRef } from "react";
import { Alert } from "react-native";
import HomeScreen from "./home.screen";
import { useHomeData } from "./useHomeData";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../../navigations/MainStack";
import { useAIPhotoStore } from "../../stores/useAIPhotoStore";
import { useTranslation } from "../../hooks/useTranslation";

const HomeLogic = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const { t } = useTranslation();
  const data = useHomeData();
  const [showAddMethodSheet, setShowAddMethodSheet] = useState<boolean>(false);
  const [showLimitModal, setShowLimitModal] = useState<boolean>(false);

  // 광고 시청 후 카메라 이동 플래그
  const shouldNavigateToCameraRef = useRef(false);

  // AI 촬영 Zustand store 사용 (전역 상태)
  const {
    count,
    maxCount,
    hasRemainingCount,
    incrementCount,
    canWatchAd,
    dailyAdCount,
    maxDailyAdCount,
    isAdLoaded,
    isAdLoading,
    showAd,
  } = useAIPhotoStore();

  const changeShowAddMethodSheet = () => {
    setShowAddMethodSheet(false);
  };

  /**
   * 추가 버튼(iOS 상단 + / Android FAB) 핸들러: 추가 방법 시트를 엶
   */
  const handleFABPress = () => {
    setShowAddMethodSheet(true);
  };

  /**
   * [AI 사진 촬영] 선택 핸들러
   */
  const handleSelectCamera = () => {
    setShowAddMethodSheet(false);

    if (!hasRemainingCount) {
      setShowLimitModal(true);
      return;
    }

    navigation.navigate("CameraCapture");
  };

  /**
   * [직접 입력] 선택 핸들러
   */
  const handleSelectManual = () => {
    setShowAddMethodSheet(false);
    navigation.navigate("AddSubscription", {});
  };

  /**
   * 광고 시청 후 카메라 이동 핸들러
   */
  const handleWatchAdAndNavigate = async () => {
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
  const handleModalManualInput = () => {
    setShowLimitModal(false);
    navigation.navigate("AddSubscription", {});
  };

  /**
   * 모달 닫기
   */
  const handleCloseLimitModal = () => {
    setShowLimitModal(false);
  };

  /** 구독 행 → 상세 */
  const handleOpenSubscription = (subscriptionId: string) => {
    navigation.navigate("SubscriptionDetail", { subscriptionId });
  };

  /** 노선도 "+n개 더" → 결제 예정 탭 */
  const handleOpenUpcoming = () => {
    navigation.navigate("MainTabs", { screen: "UpcomingPayments" });
  };

  return (
    <HomeScreen
      data={data}
      onOpenSubscription={handleOpenSubscription}
      onOpenUpcoming={handleOpenUpcoming}
      handleFabPress={handleFABPress}
      handleSelectCamera={handleSelectCamera}
      handleSelectManual={handleSelectManual}
      showAddMethodSheet={showAddMethodSheet}
      changeShowAddMethodSheet={changeShowAddMethodSheet}
      aiPhotoCount={count}
      aiPhotoMaxCount={maxCount}
      showLimitModal={showLimitModal}
      onCloseLimitModal={handleCloseLimitModal}
      onWatchAd={handleWatchAdAndNavigate}
      onModalManualInput={handleModalManualInput}
      isAdLoading={isAdLoading}
      canWatchAd={canWatchAd}
      dailyAdCount={dailyAdCount}
      maxDailyAdCount={maxDailyAdCount}
    />
  );
};

export default HomeLogic;
