import HomeScreen from "./home.screen";
import { useHomeData } from "./useHomeData";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../../navigations/MainStack";
import { useAddSubscriptionFlow } from "../../hooks/useAddSubscriptionFlow";

const HomeLogic = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const data = useHomeData();
  // 추가 버튼(iOS 상단 + / Android FAB) → 추가 방법 시트 → AI 사진 촬영 또는 직접 입력 (분석 탭과 공용)
  const add = useAddSubscriptionFlow();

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
      handleFabPress={add.openAddMethodSheet}
      handleSelectCamera={add.handleSelectCamera}
      handleSelectManual={add.handleSelectManual}
      showAddMethodSheet={add.showAddMethodSheet}
      changeShowAddMethodSheet={add.closeAddMethodSheet}
      aiPhotoCount={add.aiPhotoCount}
      aiPhotoMaxCount={add.aiPhotoMaxCount}
      showLimitModal={add.showLimitModal}
      onCloseLimitModal={add.closeLimitModal}
      onWatchAd={add.watchAdAndNavigate}
      onModalManualInput={add.modalManualInput}
      isAdLoading={add.isAdLoading}
      canWatchAd={add.canWatchAd}
      dailyAdCount={add.dailyAdCount}
      maxDailyAdCount={add.maxDailyAdCount}
    />
  );
};

export default HomeLogic;
