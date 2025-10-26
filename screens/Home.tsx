import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import styled from "styled-components";
import { View, FlatList } from "react-native";
import { useCallback } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import { Subscription } from "../types/Subscription";
import { useSubscriptions } from "../hooks/useSubscriptions";
import { useNotification } from "../context/NotificationProvider";
import EmptyState from "../components/EmptyState";
import Header from "../components/home/Header";
import LoadingView from "../components/home/LoadingView";
import ErrorView from "../components/home/ErrorView";
import SubscriptionCard from "../components/home/SubscriptionCard";
import FloatingActionButton from "../components/home/FloatingActionButton";

const Container = styled(View)`
  flex: 1;
`;

const SubscriptionList = styled(FlatList)`
  flex: 1;
  padding: 20px 16px;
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
    shouldSync,
    loadSubscriptions,
    handleRefresh,
    handleDeleteSubscription,
  } = useSubscriptions();

  const { syncNotifications, hasPermission } = useNotification();

  const goToCameraCapture = () => navigation.navigate("CameraCapture");

  // 화면이 포커스될 때마다 구독 목록 새로고침 (Requirement 6.1)
  useFocusEffect(
    useCallback(() => {
      loadSubscriptions();
    }, [loadSubscriptions])
  );

  // 구독 목록이 변경될 때마다 알림 동기화 (Requirement 6.2)
  useFocusEffect(
    useCallback(() => {
      const syncIfNeeded = async () => {
        // 권한이 있고 구독이 있으며 동기화가 필요한 경우에만 실행
        if (hasPermission && subscriptions.length > 0 && shouldSync) {
          try {
            // Subscription 타입을 syncNotifications가 기대하는 형식으로 매핑
            const mappedSubscriptions = subscriptions.map((sub) => ({
              id: sub.id,
              service_name: sub.serviceName,
              price: sub.price,
              payment_date: sub.paymentDate ?? null,
            }));

            await syncNotifications(mappedSubscriptions);
            console.log("[Home] 알림 동기화 완료");
          } catch (error) {
            console.error("[Home] 알림 동기화 실패:", error);
          }
        }
      };

      syncIfNeeded();
    }, [subscriptions, shouldSync, syncNotifications, hasPermission])
  );

  // 구독 카드 렌더링
  const renderSubscriptionItem = ({ item }: { item: Subscription }) => {
    const isDark = theme.bg !== "#FFFFFF";

    return (
      <SubscriptionCard
        subscription={item}
        isDark={isDark}
        textColor={theme.text}
        onPress={() => {
          // 향후 구독 상세 화면으로 이동
          console.log("구독 선택:", item.serviceName);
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
        <EmptyState
          type="no-subscriptions"
          onChooseAddSubscription={goToCameraCapture}
        />
      </Container>
    );
  }

  // 구독 목록
  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <Header />
      <SubscriptionList
        data={subscriptions}
        renderItem={renderSubscriptionItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        showsVerticalScrollIndicator={false}
      />
      <FloatingActionButton
        onPress={goToCameraCapture}
        bottom={20 + insets.bottom}
      />
    </Container>
  );
}
