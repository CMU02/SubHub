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
  // 빈 화면의 추가 행동과 Android FAB 메뉴. iOS 추가 버튼은 하단 탭(components/GlassTabBar.tsx)에 있음
  const add = useAddSubscriptionFlow();

  // "방금 추가" 표시는 추가를 마치고 돌아온 이 순간만: 홈을 떠나면(상세·다른 탭·추가 흐름) 지움
  useFocusEffect(useCallback(() => () => useAddCompletionStore.getState().clear(), []));

  /** 구독 행 → 상세 (홈 탭 스택에 쌓여 탭 바가 보임) */
  const handleOpenSubscription = (subscriptionId: string) => {
    navigation.navigate("SubscriptionDetail", { subscriptionId });
  };

  // 메뉴는 모달이 아니라서 내려가기를 기다리지 않고 바로 다음 화면으로 감
  const choose = (action: () => void) => () => {
    action();
    add.onAddMethodSheetClosed();
  };

  return (
    <HomeScreen
      data={data}
      onOpenSubscription={handleOpenSubscription}
      addMenuOpen={add.showAddMethodSheet}
      onToggleAddMenu={add.showAddMethodSheet ? add.closeAddMethodSheet : add.openAddMethodSheet}
      onCloseAddMenu={add.closeAddMethodSheet}
      onSelectCamera={choose(add.handleSelectCamera)}
      onSelectManual={choose(add.handleSelectManual)}
      onSelectPreset={choose(add.handleSelectPreset)}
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
