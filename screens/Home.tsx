import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import styled from "styled-components";
import { View, FlatList, Dimensions } from "react-native";
import { useCallback, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import { Subscription } from "../types/Subscription";
import { useSubscriptions } from "../hooks/useSubscriptions";
import EmptyState from "../components/EmptyState";
import Header from "../components/home/Header";
import LoadingView from "../components/home/LoadingView";
import ErrorView from "../components/home/ErrorView";
import SubscriptionCard from "../components/home/SubscriptionCard";
import FloatingActionButton from "../components/home/FloatingActionButton";
import AddMethodBottomSheet from "../components/home/AddMethodBottomSheet";
import AdBanner from "../components/AdBanner";
import ExpenseDashboard from "../components/home/ExpenseDashboard";
import { _spacing } from "../utils/responsive";

// 화면 크기 가져오기
const { height: HEIGHT } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _listPaddingVertical = _spacing * 1.67; // 20px → 반응형
const _listPaddingHorizontal = _spacing * 1.33; // 16px → 반응형
const _contentPaddingBottom = HEIGHT * 0.12; // 100px → 화면 높이의 12%

const Container = styled(View)`
  flex: 1;
`;

const SubscriptionList = styled(FlatList)`
  flex: 1;
  padding: ${_listPaddingVertical}px ${_listPaddingHorizontal}px;
` as unknown as typeof FlatList;

export default function Home() {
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

  const [showAddMethodSheet, setShowAddMethodSheet] = useState(false);

  const handleFABPress = () => {
    setShowAddMethodSheet(true);
  };

  const handleSelectBulkImport = () => {
    setShowAddMethodSheet(false);
    navigation.navigate("PrivacyIntro");
  };

  const handleSelectCamera = () => {
    setShowAddMethodSheet(false);
    navigation.navigate("CameraCapture");
  };

  const handleSelectManual = () => {
    setShowAddMethodSheet(false);
    navigation.navigate("AddSubscription", {});
  };

  // 화면이 포커스될 때마다 구독 목록 새로고침
  useFocusEffect(
    useCallback(() => {
      loadSubscriptions();
    }, [loadSubscriptions])
  );

  // 구독 카드 렌더링
  const renderSubscriptionItem = ({
    item,
    index,
  }: {
    item: Subscription;
    index: number;
  }) => {
    return (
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
    );
  };

  // 로딩 상태
  if (loading) {
    return <LoadingView backgroundColor={theme.bg} />;
  }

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

  // 빈 상태
  if (subscriptions.length === 0) {
    return (
      <Container style={{ backgroundColor: theme.bg }}>
        <Header />
        {/* <AdBanner /> */}
        <EmptyState
          type="no-subscriptions"
          onChooseAddSubscription={handleFABPress}
        />

        {/* 구독 추가 방법 선택 바텀 시트 */}
        <AddMethodBottomSheet
          visible={showAddMethodSheet}
          onClose={() => setShowAddMethodSheet(false)}
          onSelectBulkImport={handleSelectBulkImport}
          onSelectCamera={handleSelectCamera}
          onSelectManual={handleSelectManual}
        />
      </Container>
    );
  }

  // 구독 목록
  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <Header />
      {/* <AdBanner /> */}
      {/* 구독이 있을 때만 ExpenseDashboard 표시 */}
      {subscriptions.length > 0 && (
        <ExpenseDashboard subscriptions={subscriptions} />
      )}
      <SubscriptionList
        data={subscriptions}
        renderItem={renderSubscriptionItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: _contentPaddingBottom }}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        showsVerticalScrollIndicator={false}
        bounces={false}
        alwaysBounceVertical={false}
      />
      <FloatingActionButton
        onPress={handleFABPress}
        bottom={20 + insets.bottom}
      />

      {/* 구독 추가 방법 선택 바텀 시트 */}
      <AddMethodBottomSheet
        visible={showAddMethodSheet}
        onClose={() => setShowAddMethodSheet(false)}
        onSelectBulkImport={handleSelectBulkImport}
        onSelectCamera={handleSelectCamera}
        onSelectManual={handleSelectManual}
      />
    </Container>
  );
}
