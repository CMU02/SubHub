import { Dimensions, FlatList, View } from "react-native";
import { _spacing } from "../../utils/responsive";
import { styled } from "styled-components";
import { useColors } from "../../context/ThemeProvider";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../../navigations/MainStack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCallback } from "react";
import { useSubscriptionStore } from "../../stores/useSubscriptionStore";
import { useTranslation } from "../../hooks/useTranslation";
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
import ConfirmModal from "../../components/ConfirmModal";
import AdBanner from "../../components/AdBanner";

// 화면 크기 가져오기
const { height: HEIGHT } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _listPaddingVertical = _spacing * 1.67;
const _listPaddingHorizontal = _spacing * 1.33;
const _contentPaddingBottom = HEIGHT * 0.12;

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
  const { t } = useTranslation();

  const {
    subscriptions,
    loading,
    refreshing,
    error,
    loadSubscriptions,
    handleRefresh,
    deleteModal,
    openDeleteModal,
    closeDeleteModal,
    confirmDeleteSubscription,
    resultModal,
    closeResultModal,
  } = useSubscriptionStore();

  const hasNoSubscriptions = subscriptions.length !== 0;

  useFocusEffect(
    useCallback(() => {
      loadSubscriptions();
    }, [loadSubscriptions]),
  );

  if (loading) return <LoadingView backgroundColor={theme.bg} />;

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
      <AdBanner />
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
              onDelete={() => openDeleteModal(item)}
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

      <AddMethodBottomSheet
        visible={showAddMethodSheet}
        onClose={changeShowAddMethodSheet}
        onSelectCamera={handleSelectCamera}
        onSelectManual={handleSelectManual}
        aiPhotoCount={aiPhotoCount}
        aiPhotoMaxCount={aiPhotoMaxCount}
      />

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

      {/* 구독 삭제 확인 모달 */}
      <ConfirmModal
        visible={deleteModal.visible}
        title={t("subscription.deleteTitle")}
        message={t("subscription.deleteMessage", {
          serviceName: deleteModal.subscription?.serviceName || "",
        })}
        buttons={[
          {
            text: t("common.cancel"),
            onPress: closeDeleteModal,
            style: "cancel",
          },
          {
            text: t("common.delete"),
            onPress: confirmDeleteSubscription,
            style: "destructive",
          },
        ]}
        onClose={closeDeleteModal}
      />

      {/* 결과 알림 모달 */}
      {resultModal.visible && (
        <ConfirmModal
          visible={resultModal.visible}
          title={
            resultModal.type === "success"
              ? t("common.success")
              : t("common.error")
          }
          message={resultModal.message ? t(resultModal.message) : ""}
          buttons={[
            {
              text: t("common.ok"),
              onPress: closeResultModal,
              style: "default",
            },
          ]}
          onClose={closeResultModal}
        />
      )}
    </Container>
  );
};

export default HomeScreen;
