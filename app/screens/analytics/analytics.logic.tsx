import { useNavigation } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { useAddSubscriptionFlow } from "../../hooks/useAddSubscriptionFlow";
import type { AnalyticsStackList, TabStackNavigationProp } from "../../navigations/types";
import AnalyticsScreen, { type AnalyticsView } from "./analytics.screen";
import { useAnalyticsData } from "./useAnalyticsData";

// 개발 빌드에서 처음 고를 보기 (screens/analytics/devSample.ts). 릴리스에서는 항상 구독별
const INITIAL_VIEW: AnalyticsView =
  (__DEV__ ? require("./devSample").DEV_INITIAL_VIEW : null) ?? "subscription";

const AnalyticsLogic = () => {
  const navigation = useNavigation<TabStackNavigationProp<AnalyticsStackList, "AnalyticsRoot">>();
  const data = useAnalyticsData();
  const [view, setView] = useState<AnalyticsView>(INITIAL_VIEW);
  // 빈 상태의 "구독 추가하기"와 Android FAB 메뉴
  const add = useAddSubscriptionFlow();

  /** 구독별 행 → 구독 상세 (분석 탭 스택에 쌓임) */
  const handleOpenSubscription = useCallback(
    (subscriptionId: string) => {
      navigation.navigate("SubscriptionDetail", { subscriptionId });
    },
    [navigation],
  );

  return (
    <AnalyticsScreen
      data={data}
      view={view}
      onChangeView={setView}
      onOpenSubscription={handleOpenSubscription}
      add={add}
    />
  );
};

export default AnalyticsLogic;
