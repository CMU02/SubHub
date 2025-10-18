import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import styled from "styled-components";
import EmptyState from "../components/EmptyState";
import Header from "../components/home/Header";
import { useColors } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import {
  View,
  FlatList,
  Text,
  ActivityIndicator,
  Alert,
  Image,
  TouchableOpacity,
} from "react-native";
import { useState, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Subscription } from "../types/Subscription";
import {
  getSubscriptions,
  deleteSubscription,
} from "../services/subscriptionService";
import { deleteImage } from "../services/storageService";

const Container = styled(View)`
  flex: 1;
`;

const LoadingContainer = styled(View)`
  flex: 1;
  justify-content: center;
  align-items: center;
`;

const ErrorContainer = styled(View)`
  flex: 1;
  justify-content: center;
  align-items: center;
  padding: 20px;
`;

const ErrorText = styled(Text)`
  font-size: 16px;
  text-align: center;
  margin-bottom: 20px;
  font-family: Paperlogy-Regular;
`;

const RetryButton = styled(TouchableOpacity)`
  background-color: #007aff;
  padding: 12px 24px;
  border-radius: 8px;
`;

const RetryButtonText = styled(Text)`
  color: white;
  font-size: 16px;
  font-family: Paperlogy-Medium;
`;

const SubscriptionList = styled(FlatList)`
  flex: 1;
  padding: 16px;
` as unknown as typeof FlatList;

const SubscriptionCard = styled(TouchableOpacity)<{ $cardBg: string }>`
  background-color: ${(props) => props.$cardBg};
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  flex-direction: row;
  align-items: center;
`;

const SubscriptionImage = styled(Image)`
  width: 60px;
  height: 60px;
  border-radius: 8px;
  margin-right: 12px;
`;

const SubscriptionImagePlaceholder = styled(View)<{ $placeholderBg: string }>`
  width: 60px;
  height: 60px;
  border-radius: 8px;
  margin-right: 12px;
  background-color: ${(props) => props.$placeholderBg};
  justify-content: center;
  align-items: center;
`;

const SubscriptionInfo = styled(View)`
  flex: 1;
`;

const ServiceName = styled(Text)<{ $textColor: string }>`
  font-size: 18px;
  font-family: Paperlogy-SemiBold;
  color: ${(props) => props.$textColor};
  margin-bottom: 4px;
`;

const PriceText = styled(Text)<{ $textColor: string }>`
  font-size: 16px;
  font-family: Paperlogy-Medium;
  color: ${(props) => props.$textColor};
  margin-bottom: 2px;
`;

const BillingCycleText = styled(Text)<{ $textColor: string }>`
  font-size: 14px;
  font-family: Paperlogy-Regular;
  color: ${(props) => props.$textColor};
  opacity: 0.7;
`;

const FABContainer = styled(View)`
  position: absolute;
  right: 20px;
  bottom: 20px;
`;

const FAB = styled(TouchableOpacity)`
  width: 60px;
  height: 60px;
  border-radius: 30px;
  background-color: #007aff;
  justify-content: center;
  align-items: center;
  shadow-color: #000;
  shadow-offset: 0px 4px;
  shadow-opacity: 0.3;
  shadow-radius: 8px;
  elevation: 8;
`;

export default function Home() {
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const insets = useSafeAreaInsets();

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const goToChooseSubscription = () =>
    navigation.navigate("ChooseSubscriptionSource");

  // 구독 목록 조회 함수 (Requirement 10.2)
  // forceRefresh: 캐시를 무시하고 서버에서 새로 가져올지 여부
  const loadSubscriptions = useCallback(
    async (forceRefresh: boolean = false) => {
      try {
        setLoading(true);
        setError(null);

        const response = await getSubscriptions(forceRefresh);

        if (response.success && response.data) {
          setSubscriptions(response.data);
        } else {
          setError(response.error || "구독 목록을 불러오는데 실패했습니다");
        }
      } catch (err) {
        console.error("구독 목록 조회 오류:", err);
        setError("구독 목록을 불러오는데 실패했습니다");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Pull-to-Refresh 핸들러
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSubscriptions(true); // 강제 새로고침
    setRefreshing(false);
  }, [loadSubscriptions]);

  // 화면이 포커스될 때마다 구독 목록 새로고침
  useFocusEffect(
    useCallback(() => {
      loadSubscriptions();
    }, [loadSubscriptions])
  );

  // 구독 삭제 함수 (Requirement 10.4)
  const handleDeleteSubscription = useCallback(
    async (subscription: Subscription) => {
      // 삭제 확인 다이얼로그 표시
      Alert.alert(
        "구독 삭제",
        `${subscription.serviceName} 구독을 삭제하시겠습니까?`,
        [
          {
            text: "취소",
            style: "cancel",
          },
          {
            text: "삭제",
            style: "destructive",
            onPress: async () => {
              try {
                setLoading(true);

                // 이미지가 있는 경우 먼저 삭제
                if (subscription.imageUrl) {
                  // URL에서 경로 추출
                  const urlParts = subscription.imageUrl.split(
                    "/subscription_images/"
                  );
                  if (urlParts.length > 1) {
                    const imagePath = urlParts[1];
                    await deleteImage(imagePath);
                  }
                }

                // 구독 정보 삭제
                const response = await deleteSubscription(subscription.id);

                if (!response.success) {
                  Alert.alert(
                    "오류",
                    response.error || "구독 삭제에 실패했습니다"
                  );
                  return;
                }

                // 목록 새로고침
                await loadSubscriptions();

                Alert.alert("성공", "구독이 삭제되었습니다");
              } catch (error) {
                console.error("구독 삭제 오류:", error);
                Alert.alert("오류", "구독 삭제에 실패했습니다");
              } finally {
                setLoading(false);
              }
            },
          },
        ]
      );
    },
    [loadSubscriptions]
  );

  // 구독 카드 렌더링
  const renderSubscriptionItem = ({ item }: { item: Subscription }) => (
    <SubscriptionCard
      $cardBg={theme.bg === "#FFFFFF" ? "#F5F5F5" : "#2C2C2E"}
      onPress={() => {
        // 향후 구독 상세 화면으로 이동
        console.log("구독 선택:", item.serviceName);
      }}
      onLongPress={() => handleDeleteSubscription(item)}
    >
      {item.imageUrl ? (
        <SubscriptionImage source={{ uri: item.imageUrl }} />
      ) : (
        <SubscriptionImagePlaceholder
          $placeholderBg={theme.bg === "#FFFFFF" ? "#E0E0E0" : "#3C3C3E"}
        >
          <Text style={{ fontSize: 24 }}>📱</Text>
        </SubscriptionImagePlaceholder>
      )}
      <SubscriptionInfo>
        <ServiceName $textColor={theme.text}>{item.serviceName}</ServiceName>
        <PriceText $textColor={theme.text}>
          {item.price.toLocaleString()} {item.currency}
        </PriceText>
        <BillingCycleText $textColor={theme.text}>
          {item.billingCycle}
          {item.paymentDate && ` · 매월 ${item.paymentDate}일`}
        </BillingCycleText>
      </SubscriptionInfo>
    </SubscriptionCard>
  );

  // 로딩 상태 처리
  if (loading) {
    return (
      <Container style={{ backgroundColor: theme.bg }}>
        <Header />
        <LoadingContainer>
          <ActivityIndicator size="large" color="#007AFF" />
        </LoadingContainer>
      </Container>
    );
  }

  // 오류 상태 처리
  if (error) {
    return (
      <Container style={{ backgroundColor: theme.bg }}>
        <Header />
        <ErrorContainer>
          <ErrorText style={{ color: theme.text }}>{error}</ErrorText>
          <RetryButton onPress={() => loadSubscriptions(false)}>
            <RetryButtonText>다시 시도</RetryButtonText>
          </RetryButton>
        </ErrorContainer>
      </Container>
    );
  }

  // EmptyState 조건부 렌더링 (구독이 없을 때만 표시)
  if (subscriptions.length === 0) {
    return (
      <Container style={{ backgroundColor: theme.bg }}>
        <Header />
        <EmptyState
          type="no-subscriptions"
          onChooseAddSubscription={goToChooseSubscription}
        />
        <FABContainer style={{ bottom: 20 + insets.bottom }}>
          <FAB onPress={goToChooseSubscription}>
            <Ionicons name="add" size={32} color="white" />
          </FAB>
        </FABContainer>
      </Container>
    );
  }

  // 구독 목록 UI 구현 (FlatList)
  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <Header />
      <SubscriptionList
        data={subscriptions}
        renderItem={renderSubscriptionItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshing={refreshing}
        onRefresh={handleRefresh}
      />
      <FABContainer style={{ bottom: 20 + insets.bottom }}>
        <FAB onPress={goToChooseSubscription}>
          <Ionicons name="add" size={32} color="white" />
        </FAB>
      </FABContainer>
    </Container>
  );
}
