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
  // Android FAB 메뉴도 닫음: 열어 둔 채 탭을 옮기면 보이지 않는 메뉴가 뒤로 키를 가로챔
  const { closeAddMethodSheet } = add;
  useFocusEffect(
    useCallback(
      () => () => {
        useAddCompletionStore.getState().clear();
        closeAddMethodSheet();
      },
      [closeAddMethodSheet],
    ),
  );

  /** 구독 행 → 상세 (홈 탭 스택에 쌓여 탭 바가 보임) */
  const handleOpenSubscription = (subscriptionId: string) => {
    navigation.navigate("SubscriptionDetail", { subscriptionId });
  };

  return (
    <HomeScreen
      data={data}
      onOpenSubscription={handleOpenSubscription}
      addMenuOpen={add.showAddMethodSheet}
      onToggleAddMenu={add.showAddMethodSheet ? add.closeAddMethodSheet : add.openAddMethodSheet}
      onCloseAddMenu={add.closeAddMethodSheet}
      onSelectCamera={add.chooseFromMenu(add.handleSelectCamera)}
      onSelectManual={add.chooseFromMenu(add.handleSelectManual)}
      onSelectPreset={add.chooseFromMenu(add.handleSelectPreset)}
      onEmptyCapture={add.handleSelectCamera}
      onEmptyManual={add.handleSelectManual}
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
