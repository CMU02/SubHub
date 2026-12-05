import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useCallback } from "react";
import { useAddSubscriptionFlow } from "../../hooks/useAddSubscriptionFlow";
import type { HomeStackList, TabStackNavigationProp } from "../../navigations/types";
import { useAddCompletionStore } from "../../stores/useAddCompletionStore";
import HomeScreen from "./home.screen";
import { useHomeData } from "./useHomeData";

const HomeLogic = () => {
  const navigation = useNavigation<TabStackNavigationProp<HomeStackList, "HomeRoot">>();
  const data = useHomeData();
  // 추가 버튼(iOS 상단 + / Android FAB) → 추가 방법 시트 → AI 사진 촬영, 직접 입력 또는 인기 서비스 목록 (분석 탭과 공용)
  const add = useAddSubscriptionFlow();

  // 새 정류장 표시는 추가를 마치고 돌아온 이 순간만: 홈을 떠나면(상세·다른 탭·추가 흐름) 지움
  useFocusEffect(useCallback(() => () => useAddCompletionStore.getState().clear(), []));

  /** 구독 행 → 상세 (홈 탭 스택에 쌓여 탭 바가 보임) */
  const handleOpenSubscription = (subscriptionId: string) => {
    navigation.navigate("SubscriptionDetail", { subscriptionId });
  };

  /** 노선도 "+n개 더" → 결제 예정 탭 */
  const handleOpenUpcoming = () => {
    navigation.navigate("UpcomingPayments");
  };

  return (
    <HomeScreen
      data={data}
      onOpenSubscription={handleOpenSubscription}
      onOpenUpcoming={handleOpenUpcoming}
      handleFabPress={add.openAddMethodSheet}
      handleSelectCamera={add.handleSelectCamera}
      handleSelectManual={add.handleSelectManual}
      handleSelectPreset={add.handleSelectPreset}
      showAddMethodSheet={add.showAddMethodSheet}
      changeShowAddMethodSheet={add.closeAddMethodSheet}
      onAddMethodSheetClosed={add.onAddMethodSheetClosed}
      aiPhotoCount={add.aiPhotoCount}
      showLimitModal={add.showLimitModal}
      onCloseLimitModal={add.closeLimitModal}
      onWatchAd={add.watchAdAndNavigate}
      onModalManualInput={add.modalManualInput}
      onLimitSheetClosed={add.onLimitSheetClosed}
      isAdLoading={add.isAdLoading}
      canWatchAd={add.canWatchAd}
      nextResetDate={add.nextResetDate}
      aiPhotoMaxCount={add.aiPhotoMaxCount}
    />
  );
};

export default HomeLogic;
