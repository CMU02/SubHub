import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useCallback } from "react";
import { useAddSubscriptionFlow } from "../../hooks/useAddSubscriptionFlow";
import { useConfirmDelete } from "../../hooks/useConfirmDelete";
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

  /** 꾹 누르기 메뉴 → 수정. 상세가 수정 상태로 열림 */
  const handleEditSubscription = (subscriptionId: string) => {
    navigation.navigate("SubscriptionDetail", { subscriptionId, edit: true });
  };

  const deletion = useConfirmDelete({ remove: data.remove });

  return (
    <HomeScreen
      data={data}
      onOpenSubscription={handleOpenSubscription}
      onEditSubscription={handleEditSubscription}
      onDeleteSubscription={deletion.ask}
      deleteDialog={deletion.dialog}
      add={add}
    />
  );
};

export default HomeLogic;
