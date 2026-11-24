import { useCallback, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../../navigations/MainStack";
import { useAddSubscriptionFlow } from "../../hooks/useAddSubscriptionFlow";
import { useAnalyticsData } from "./useAnalyticsData";
import AnalyticsScreen, { type AnalyticsView } from "./analytics.screen";

// 개발 빌드에서 처음 고를 보기 (screens/analytics/devSample.ts). 릴리스에서는 항상 구독별
const INITIAL_VIEW: AnalyticsView =
  (__DEV__ ? require("./devSample").DEV_INITIAL_VIEW : null) ?? "subscription";

const AnalyticsLogic = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const data = useAnalyticsData();
  const [view, setView] = useState<AnalyticsView>(INITIAL_VIEW);
  // 빈 상태의 "구독 추가하기" → 홈과 같은 추가 방법 시트 (AI 사진 촬영 / 직접 입력)
  const add = useAddSubscriptionFlow();

  /** 구독별 행 → 구독 상세 */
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
