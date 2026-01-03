import { Dimensions, FlatList, View } from "react-native";
import { _spacing } from "../../utils/responsive";
import { styled } from "styled-components";
import { useColors } from "../../context/ThemeProvider";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../../navigations/MainStack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCallback } from "react";
import { useSubscriptions } from "../../hooks/useSubscriptions";
import { HomeScreenProps } from "../../types/screens/home";
import Header from "../../components/home/Header";
import ExpenseDashboard from "../../components/home/ExpenseDashboard";
import SubscriptionCard from "../../components/home/SubscriptionCard";
import FloatingActionButton from "../../components/home/FloatingActionButton";
import AddMethodBottomSheet from "../../components/home/AddMethodBottomSheet";
import LoadingView from "../../components/home/LoadingView";
import ErrorView from "../../components/home/ErrorView";
import EmptyState from "../../components/EmptyState";
import AIPhotoLimitModal from "../../components/AIPhotoLimitModal";

// 화면 크기 가져오기
const { height: HEIGHT } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _listPaddingVertical = _spacing * 1.67; // 20px → 반응형
const _listPaddingHorizontal = _spacing * 1.33; // 16px → 반응형
const _contentPaddingBottom = HEIGHT * 0.12; // 100px → 화면 높이의 12%

const Container = styled(View)<{ backgroundColor: string }>`
  flex: 1;
  background-color: ${(props) => props.backgroundColor};
`;

const HomeScreen = ({
  handleFabPress,
  handleSelectCamera,
  handleSelectManual,
  changeShowAddMethodSheet,
  showAddMethodSheet,
  aiPhotoCount,
  aiPhotoMaxCount,
  showLimitModal,
  onCloseLimitModal,
  onWatchAd,
  onModalManualInput,
  isAdLoading,
  canWatchAd,
  dailyAdCount,
  maxDailyAdCount,
}: HomeScreenProps) => {
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const insets = useSafeAreaInsets();

  const {
    subscriptions,
    loading,
    refreshing,
    error,
    loadSubscriptions,
    handleRefresh,
    handleDeleteSubscription,
  } = useSubscriptions();

  const hasNoSubscriptions = subscriptions.length !== 0;

  /**
   * 화면이 포커스 될 때마다 구독 목록 새로고침
   */
  useFocusEffect(
    useCallback(() => {
      loadSubscriptions();
    }, [loadSubscriptions])
  );

  // 로딩 상태
  if (loading) return <LoadingView backgroundColor={theme.bg} />;
  // 오류 상태
  if (error) {
    return (
      <ErrorView
        backgroundColor={theme.bg}
        textColor={theme.text}
        errorMessage={error}
        onRetry={() => loadSubscriptions(false)}
      />
    );
  }

  return (
    <Container backgroundColor={theme.bg}>
      <Header />
      {/* <AdBanner /> */}
      {/* 구독이 있을 때만 ExpendDashboard 표시 */}
      {hasNoSubscriptions && <ExpenseDashboard subscriptions={subscriptions} />}
      {!hasNoSubscriptions ? (
        <EmptyState
          type="no-subscriptions"
          onChooseAddSubscription={handleFabPress}
        />
      ) : (
        <FlatList
          data={subscriptions}
          refreshing={refreshing}
          bounces={false}
          showsVerticalScrollIndicator={false}
          alwaysBounceVertical={false}
          onRefresh={handleRefresh}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <SubscriptionCard
              subscription={item}
              index={index}
              onPress={() => {
                navigation.navigate("SubscriptionDetail", {
                  subscriptionId: item.id,
                });
              }}
              onDelete={() => handleDeleteSubscription(item)}
            />
          )}
          contentContainerStyle={{ paddingBottom: _contentPaddingBottom }}
          style={{
            flex: 1,
            paddingVertical: _listPaddingVertical,
            paddingHorizontal: _listPaddingHorizontal,
          }}
        />
      )}
      {hasNoSubscriptions && (
        <FloatingActionButton
          onPress={handleFabPress}
          bottom={20 + insets.bottom}
        />
      )}
      {/* 구독 추가 방법 선택 바텀 시트 */}
      <AddMethodBottomSheet
        visible={showAddMethodSheet}
        onClose={changeShowAddMethodSheet}
        onSelectCamera={handleSelectCamera}
        onSelectManual={handleSelectManual}
        aiPhotoCount={aiPhotoCount}
        aiPhotoMaxCount={aiPhotoMaxCount}
      />

      {/* AI 촬영 횟수 소진 모달 */}
      <AIPhotoLimitModal
        visible={showLimitModal}
        onClose={onCloseLimitModal}
        onWatchAd={onWatchAd}
        onManualInput={onModalManualInput}
        isAdLoading={isAdLoading}
        canWatchAd={canWatchAd}
        dailyAdCount={dailyAdCount}
        maxDailyAdCount={maxDailyAdCount}
      />
    </Container>
  );
};

export default HomeScreen;
