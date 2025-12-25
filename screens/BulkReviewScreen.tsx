import {
  RouteProp,
  useNavigation,
  useRoute,
  useFocusEffect,
} from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  BackHandler,
  Platform,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import { ReviewItem, ParsedSubscription } from "../types/Subscription";
import { useTranslation } from "../hooks/useTranslation";
import { useToast } from "../context/ToastProvider";
import { createSubscription } from "../services/subscriptionService";
import SubscriptionReviewItem from "../components/bulk-review/SubscriptionReviewItem";
import EditSubscriptionModal from "../components/bulk-review/EditSubscriptionModal";
import EmptyReviewState from "../components/bulk-review/EmptyReviewState";
import AdBanner from "../components/AdBanner";
import * as Haptics from "expo-haptics";
import { _spacing, _borderRadius } from "../utils/responsive";

// 화면 크기 가져오기
const { width: WIDTH, height: HEIGHT } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _headerPadding = _spacing * 1.33; // 16px → 반응형
const _headerPaddingHorizontal = _spacing * 1.67; // 20px → 반응형
const _listPadding = _spacing * 1.33; // 16px → 반응형
const _bottomPadding = _spacing * 1.67; // 20px → 반응형
const _buttonBorderRadius = _borderRadius; // 16px → 반응형

// Styled Components
const Container = styled(View)`
  flex: 1;
`;

const Header = styled(View)`
  padding: ${_headerPadding}px ${_headerPaddingHorizontal}px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  border-bottom-width: 1px;
`;

const HeaderTitle = styled(Text)`
  font-family: Paperlogy-Bold;
  font-size: 20px;
  flex: 1;
  text-align: center;
`;

const BackButton = styled(TouchableOpacity)`
  padding: 8px;
  border-radius: 20px;
`;

const HeaderSpacer = styled(View)`
  width: 40px;
`;

const ContentContainer = styled(ScrollView)`
  flex: 1;
`;

const ListContainer = styled(View)`
  padding: ${_listPadding}px;
`;

const BottomContainer = styled(View)`
  padding: ${_bottomPadding}px;
  border-top-width: 1px;
`;

const SaveButton = styled(TouchableOpacity)`
  padding: ${_spacing * 1.5}px;
  border-radius: ${_buttonBorderRadius}px;
  align-items: center;
  justify-content: center;
  flex-direction: row;
`;

const ButtonText = styled(Text)`
  font-family: Paperlogy-Bold;
  font-size: 17px;
  color: white;
  margin-left: 8px;
`;

const LoadingOverlay = styled(View)`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

const LoadingText = styled(Text)`
  font-family: Paperlogy-Medium;
  font-size: 16px;
  color: white;
  margin-top: 12px;
`;

const DisclaimerContainer = styled(View)`
  padding: ${_listPadding}px;
  padding-top: 0;
  padding-bottom: ${_listPadding * 0.5}px;
`;

const DisclaimerText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 13px;
  line-height: 18px;
  opacity: 0.7;
`;

export default function BulkReviewScreen() {
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const route = useRoute<RouteProp<MainStackList, "BulkReview">>();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { showError, showSuccess } = useToast();

  // route params에서 구독 목록 가져오기
  const initialSubscriptions = route.params?.subscriptions || [];

  // ReviewItem으로 변환 (임시 ID 추가)
  const [items, setItems] = useState<ReviewItem[]>(
    initialSubscriptions.map((sub, index) => ({
      ...sub,
      id: `temp-${Date.now()}-${index}`,
      isEditing: false,
      hasError: false,
    }))
  );

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveProgress, setSaveProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<ReviewItem | null>(null);
  const [failedItems, setFailedItems] = useState<ReviewItem[]>([]);
  const [showRetryButton, setShowRetryButton] = useState<boolean>(false);

  // 항목 편집 핸들러 (인라인 방식 - 현재 사용 중)
  const handleEdit = useCallback((_id: string) => {
    // 인라인 편집은 SubscriptionReviewItem 컴포넌트 내부에서 처리됨
  }, []);

  // 항목 삭제 핸들러
  const handleDelete = useCallback((id: string) => {
    setItems((prevItems) => prevItems.filter((item) => item.id !== id));
  }, []);

  // 항목 업데이트 핸들러
  const handleUpdate = useCallback(
    (id: string, updates: Partial<ParsedSubscription>) => {
      setItems((prevItems) =>
        prevItems.map((item) =>
          item.id === id ? { ...item, ...updates, hasError: false } : item
        )
      );
    },
    []
  );

  // 모달에서 저장 핸들러
  const handleModalSave = useCallback(
    (updates: Partial<ParsedSubscription>) => {
      if (editingItem) {
        handleUpdate(editingItem.id, updates);
      }
      setShowEditModal(false);
      setEditingItem(null);
    },
    [editingItem, handleUpdate]
  );

  // 뒤로가기 핸들러
  const handleBack = useCallback(() => {
    if (items.length > 0) {
      Alert.alert(t("common.confirm"), t("bulkImport.cancelConfirm"), [
        {
          text: t("common.cancel"),
          style: "cancel",
        },
        {
          text: t("common.ok"),
          onPress: () => navigation.goBack(),
        },
      ]);
    } else {
      navigation.goBack();
    }
  }, [items.length, navigation, t]);

  // 유효성 검증 (Requirements 5.1, 5.2)
  const validateItems = useCallback((): boolean => {
    let hasError = false;
    const updatedItems = items.map((item) => {
      // 서비스 이름 비어있지 않음 확인
      const serviceName = item.serviceName?.trim() || "";

      // 금액 0 이상 확인
      const price = item.price;

      const isInvalid = !serviceName || isNaN(price) || price <= 0;

      if (isInvalid) {
        hasError = true;
      }

      return {
        ...item,
        hasError: isInvalid, // 오류 항목 강조 표시
      };
    });

    setItems(updatedItems);
    return !hasError;
  }, [items]);

  // 저장 핸들러 (Requirements 5.3, 5.4, 5.5, 5.6, 5.8, 5.9)
  const handleSave = useCallback(async () => {
    // 햅틱 피드백 (가벼운 터치)
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    // 유효성 검증
    if (!validateItems()) {
      showError(t("bulkImport.validationError"));
      return;
    }

    setIsSaving(true);
    setShowRetryButton(false);
    setSaveProgress({ current: 0, total: items.length });

    let savedCount = 0;
    let failedCount = 0;
    const newFailedItems: ReviewItem[] = [];
    let hasNetworkError = false;

    // Supabase에 순차 저장
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      // 진행 상태 표시 ("2 / 5 저장 중...")
      setSaveProgress({ current: i + 1, total: items.length });

      try {
        const price = item.price;

        const result = await createSubscription({
          serviceName: item.serviceName.trim(),
          price: price,
          currency: item.currency || "KRW",
          billingCycle: "monthly",
        });

        if (result.success) {
          savedCount++;
        } else {
          failedCount++;
          newFailedItems.push(item);

          // Supabase 오류 처리
          if (result.error) {
            const errorMessage = result.error.toLowerCase();
            if (
              errorMessage.includes("network") ||
              errorMessage.includes("connection") ||
              errorMessage.includes("timeout")
            ) {
              hasNetworkError = true;
            }
          }
        }
      } catch (error) {
        console.error("구독 저장 오류:", error);
        failedCount++;
        newFailedItems.push(item);

        // 네트워크 오류 감지
        if (error instanceof Error) {
          const errorMessage = error.message.toLowerCase();
          if (
            errorMessage.includes("network") ||
            errorMessage.includes("connection") ||
            errorMessage.includes("timeout") ||
            errorMessage.includes("fetch")
          ) {
            hasNetworkError = true;
          }
        }
      }
    }

    setIsSaving(false);
    setSaveProgress(null);

    // 부분 실패 처리 (일부 성공, 일부 실패)
    if (failedCount === 0) {
      // 모두 성공 - 성공 햅틱 피드백
      if (Platform.OS === "ios") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      // 성공 토스트 메시지
      showSuccess(t("bulkImport.saveSuccess", { count: String(savedCount) }));
      // 홈 화면으로 이동하고 구독 목록 새로고침
      setTimeout(() => {
        navigation.navigate("Home");
      }, 500);
    } else if (savedCount > 0) {
      // 일부 성공
      showSuccess(
        t("bulkImport.savePartialSuccess", {
          saved: String(savedCount),
          failed: String(failedCount),
        })
      );
      // 실패한 항목만 유지
      setItems(newFailedItems);
      setFailedItems(newFailedItems);
      setShowRetryButton(true);
    } else {
      // 모두 실패
      if (hasNetworkError) {
        showError(t("errors.network"));
      } else {
        showError(t("bulkImport.saveFailed"));
      }
      setFailedItems(newFailedItems);
      setShowRetryButton(true);
    }
  }, [items, validateItems, navigation, t, showError, showSuccess]);

  // 재시도 핸들러 (Requirements 10.3, 10.4)
  const handleRetry = useCallback(async () => {
    // 실패한 항목만 다시 저장 시도
    await handleSave();
  }, [handleSave]);

  // Android 하드웨어 뒤로가기 버튼 처리
  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        if (items.length > 0 && !isSaving) {
          Alert.alert(t("common.confirm"), t("bulkImport.cancelConfirm"), [
            {
              text: t("common.cancel"),
              style: "cancel",
            },
            {
              text: t("common.ok"),
              onPress: () => {
                // 임시 데이터 삭제
                setItems([]);
                setFailedItems([]);
                navigation.goBack();
              },
            },
          ]);
          return true; // 이벤트 처리됨
        }
        return false; // 기본 동작 수행
      };

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress
      );

      return () => subscription.remove();
    }, [items.length, isSaving, navigation, t])
  );

  // 빈 상태 렌더링
  if (items.length === 0) {
    return (
      <Container style={{ backgroundColor: theme.bg }}>
        <Header style={{ borderBottomColor: theme.text + "20" }}>
          <BackButton
            onPress={handleBack}
            accessibilityLabel={t("common.back")}
            accessibilityHint="이전 화면으로 돌아갑니다"
            accessibilityRole="button"
          >
            <Ionicons name="chevron-back" size={24} color={theme.text} />
          </BackButton>
          <HeaderTitle style={{ color: theme.text }}>
            {t("bulkImport.reviewTitle")}
          </HeaderTitle>
          <HeaderSpacer />
        </Header>
        {/* <AdBanner /> */}
        <EmptyReviewState
          onManualInput={() => navigation.navigate("AddSubscription", {})}
        />
      </Container>
    );
  }

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      {/* 헤더 */}
      <Header style={{ borderBottomColor: theme.text + "20" }}>
        <BackButton
          onPress={handleBack}
          accessibilityLabel={t("common.back")}
          accessibilityHint="이전 화면으로 돌아갑니다"
          accessibilityRole="button"
        >
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </BackButton>
        <HeaderTitle style={{ color: theme.text }}>
          {t("bulkImport.reviewTitle")}
        </HeaderTitle>
        <HeaderSpacer />
      </Header>

      {/* 배너 광고 */}
      {/* <AdBanner /> */}

      {/* 스크롤 가능한 리스트 */}
      <ContentContainer
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        {/* OCR 인식 안내 문구 */}
        <DisclaimerContainer>
          <DisclaimerText style={{ color: theme.text }}>
            {t("ocr.disclaimer")}
          </DisclaimerText>
        </DisclaimerContainer>

        <ListContainer>
          {items.map((item) => (
            <SubscriptionReviewItem
              key={item.id}
              item={item}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onUpdate={handleUpdate}
            />
          ))}
        </ListContainer>
      </ContentContainer>

      {/* 하단 고정 저장 버튼 */}
      <BottomContainer
        style={{
          paddingBottom: insets.bottom + 20,
          borderTopColor: theme.text + "20",
        }}
      >
        {showRetryButton && (
          <SaveButton
            disabled={isSaving}
            onPress={handleRetry}
            style={{
              backgroundColor: isSaving ? theme.text + "50" : "#FF9500",
              opacity: isSaving ? 0.6 : 1,
              shadowColor: "#FF9500",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 5,
              marginBottom: 12,
            }}
            accessibilityLabel={t("bulkImport.retryButton")}
            accessibilityHint="실패한 구독 항목을 다시 저장합니다"
            accessibilityRole="button"
            accessibilityState={{ disabled: isSaving }}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Ionicons name="refresh" size={24} color="white" />
                <ButtonText>{t("bulkImport.retryButton")}</ButtonText>
              </>
            )}
          </SaveButton>
        )}
        <SaveButton
          disabled={isSaving}
          onPress={handleSave}
          style={{
            backgroundColor: isSaving ? theme.text + "50" : "#007AFF",
            opacity: isSaving ? 0.6 : 1,
            shadowColor: "#007AFF",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 5,
          }}
          accessibilityLabel={t("bulkImport.saveButton", {
            count: String(items.length),
          })}
          accessibilityHint="모든 구독 항목을 저장하고 홈 화면으로 이동합니다"
          accessibilityRole="button"
          accessibilityState={{ disabled: isSaving }}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={24} color="white" />
              <ButtonText>
                {t("bulkImport.saveButton", { count: String(items.length) })}
              </ButtonText>
            </>
          )}
        </SaveButton>
      </BottomContainer>

      {/* 로딩 오버레이 */}
      {isSaving && saveProgress && (
        <LoadingOverlay>
          <ActivityIndicator size="large" color="white" />
          <LoadingText>
            {t("bulkImport.savingProgress", {
              current: String(saveProgress.current),
              total: String(saveProgress.total),
            })}
          </LoadingText>
        </LoadingOverlay>
      )}

      {/* 편집 모달 (선택적 사용) */}
      <EditSubscriptionModal
        visible={showEditModal}
        item={editingItem}
        onClose={() => {
          setShowEditModal(false);
          setEditingItem(null);
        }}
        onSave={handleModalSave}
      />
    </Container>
  );
}
