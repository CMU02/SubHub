import { useState, useRef } from "react";
import { Alert } from "react-native";
import HomeScreen from "./home.screen";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../../navigations/MainStack";
import { useAIPhotoCount } from "../../hooks/useAIPhotoCount";
import { useRewardedInterstitialAd } from "../../hooks/useRewardedInterstitialAd";
import { useTranslation } from "../../hooks/useTranslation";

const HomeLogic = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const { t } = useTranslation();
  const [showAddMethodSheet, setShowAddMethodSheet] = useState<boolean>(false);
  const [showLimitModal, setShowLimitModal] = useState<boolean>(false);

  // 광고 시청 후 카메라 이동 플래그
  const shouldNavigateToCameraRef = useRef(false);

  // AI 촬영 횟수 관리
  const {
    count,
    maxCount,
    hasRemainingCount,
    incrementCount,
    canWatchAd,
    dailyAdCount,
    maxDailyAdCount,
  } = useAIPhotoCount();

  // 보상형 전면 광고
  const {
    isLoaded: isAdLoaded,
    isLoading: isAdLoading,
    showAd,
  } = useRewardedInterstitialAd(() => {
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

  const changeShowAddMethodSheet = () => {
    setShowAddMethodSheet(false);
  };

  /**
   * 플로팅 액션 버튼(FAB) 클릭 핸들러
   */
  const handleFABPress = () => {
    setShowAddMethodSheet(true);
  };

  /**
   * [AI 사진 촬영] 선택 핸들러
   * 촬영 횟수가 남아있으면 카메라 화면으로 이동
   * 소진되었으면 모달 표시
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
      Alert.alert(t("common.info"), "오늘 광고 시청 횟수를 모두 사용했습니다.");
      return;
    }

    if (!isAdLoaded) {
      Alert.alert(t("common.error"), t("aiPhoto.adLoadingError"));
      return;
    }

    // 카메라 이동 플래그 설정
    shouldNavigateToCameraRef.current = true;
    await showAd();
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

  return (
    <HomeScreen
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
