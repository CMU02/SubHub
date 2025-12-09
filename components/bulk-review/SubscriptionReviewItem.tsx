import { useState, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  Animated,
  Platform,
  Dimensions,
} from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../../context/ThemeProvider";
import { ReviewItem, ParsedSubscription } from "../../types/Subscription";
import { useTranslation } from "../../hooks/useTranslation";
import * as Haptics from "expo-haptics";
import { _spacing, _borderRadius } from "../../utils/responsive";

// 화면 크기 가져오기
const { width: WIDTH } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _itemPadding = _spacing * 1.33; // 16px → 반응형
const _itemMarginBottom = _spacing; // 12px → 반응형
const _itemBorderRadius = _borderRadius * 0.75; // 12px → 반응형
const _inputPadding = _spacing * 0.67; // 8px → 반응형
const _inputPaddingHorizontal = _spacing; // 12px → 반응형
const _inputBorderRadius = _borderRadius * 0.5; // 8px → 반응형

// Styled Components
const ItemContainer = styled(View)<{
  $hasError: boolean;
  $borderColor: string;
}>`
  border-radius: ${_itemBorderRadius}px;
  padding: ${_itemPadding}px;
  margin-bottom: ${_itemMarginBottom}px;
  border-width: ${(props) => (props.$hasError ? "2px" : "1px")};
  border-color: ${(props) =>
    props.$hasError ? "#FF3B30" : props.$borderColor};
`;

const ItemHeader = styled(View)`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
`;

const ServiceNameContainer = styled(View)`
  flex: 1;
  margin-right: 12px;
`;

const ServiceNameText = styled(Text)`
  font-family: Paperlogy-SemiBold;
  font-size: 16px;
`;

const ServiceNameInput = styled(TextInput)`
  font-family: Paperlogy-SemiBold;
  font-size: 16px;
  padding: ${_inputPadding}px ${_inputPaddingHorizontal}px;
  border-radius: ${_inputBorderRadius}px;
  border-width: 1.5px;
  border-color: #007aff;
`;

const ActionButtons = styled(View)`
  flex-direction: row;
  gap: 8px;
`;

const ActionButton = styled(TouchableOpacity)`
  padding: ${_inputPadding}px;
  border-radius: ${_inputBorderRadius}px;
`;

const PriceContainer = styled(View)`
  flex-direction: row;
  align-items: center;
`;

const PriceText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 14px;
`;

const PriceInput = styled(TextInput)`
  font-family: Paperlogy-Regular;
  font-size: 14px;
  padding: ${_inputPadding}px ${_inputPaddingHorizontal}px;
  border-radius: ${_inputBorderRadius}px;
  border-width: 1.5px;
  border-color: #007aff;
  flex: 1;
`;

const FailedBadge = styled(View)`
  background-color: #ff3b30;
  padding: 4px 12px;
  border-radius: 12px;
  margin-top: 8px;
  align-self: flex-start;
`;

const FailedBadgeText = styled(Text)`
  font-family: Paperlogy-SemiBold;
  font-size: 12px;
  color: white;
`;

const ErrorText = styled(Text)`
  font-family: Paperlogy-Medium;
  font-size: 12px;
  color: #ff3b30;
  margin-top: 8px;
`;

interface SubscriptionReviewItemProps {
  item: ReviewItem;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<ParsedSubscription>) => void;
}

export default function SubscriptionReviewItem({
  item,
  onEdit,
  onDelete,
  onUpdate,
}: SubscriptionReviewItemProps) {
  const theme = useColors();
  const { t } = useTranslation();

  const [isEditingInline, setIsEditingInline] = useState<boolean>(false);
  const [editedServiceName, setEditedServiceName] = useState<string>(
    item.serviceName || ""
  );
  const [editedPrice, setEditedPrice] = useState<string>(
    typeof item.price === "string" ? item.price : String(item.price)
  );

  // 슬라이드 아웃 애니메이션을 위한 Animated Value
  const slideAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  // 인라인 편집 시작
  const handleStartEdit = () => {
    // 햅틱 피드백 (가벼운 터치)
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    setIsEditingInline(true);
    setEditedServiceName(item.serviceName || "");
    setEditedPrice(
      typeof item.price === "string" ? item.price : String(item.price)
    );
  };

  // 인라인 편집 저장
  const handleSaveEdit = () => {
    const trimmedName = editedServiceName.trim();
    const cleanedPrice = editedPrice.replace(/[,]/g, "");
    const priceNumber = parseFloat(cleanedPrice);

    // 유효성 검증
    if (!trimmedName || isNaN(priceNumber) || priceNumber <= 0) {
      Alert.alert(t("common.error"), t("bulkImport.validationErrorMessage"));
      return;
    }

    // 업데이트
    onUpdate(item.id, {
      serviceName: trimmedName,
      price: priceNumber,
    });

    setIsEditingInline(false);
  };

  // 인라인 편집 취소
  const handleCancelEdit = () => {
    setIsEditingInline(false);
    setEditedServiceName(item.serviceName || "");
    setEditedPrice(
      typeof item.price === "string" ? item.price : String(item.price)
    );
  };

  // 삭제 핸들러 (슬라이드 아웃 애니메이션 포함)
  const handleDelete = () => {
    // 햅틱 피드백 (중간 강도)
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    // 슬라이드 아웃 애니메이션
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -300, // 왼쪽으로 슬라이드
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0, // 페이드 아웃
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // 애니메이션 완료 후 삭제
      onDelete(item.id);
    });
  };

  return (
    <Animated.View
      style={{
        transform: [{ translateX: slideAnim }],
        opacity: opacityAnim,
      }}
    >
      <ItemContainer
        $hasError={item.hasError}
        $borderColor={theme.text + "20"}
        style={{ backgroundColor: theme.bg }}
      >
        {/* 헤더: 서비스 이름 + 액션 버튼 */}
        <ItemHeader>
          <ServiceNameContainer>
            {isEditingInline ? (
              <ServiceNameInput
                value={editedServiceName}
                onChangeText={setEditedServiceName}
                placeholder={t("addSubscription.serviceName")}
                placeholderTextColor={theme.text + "50"}
                style={{
                  color: theme.text,
                  backgroundColor: theme.bg,
                }}
                autoFocus
                accessibilityLabel={t("addSubscription.serviceName")}
                accessibilityHint="구독 서비스의 이름을 입력하세요"
              />
            ) : (
              <ServiceNameText
                style={{ color: theme.text }}
                accessibilityLabel={`서비스 이름: ${
                  item.serviceName || t("bulkImport.recognitionFailed")
                }`}
              >
                {item.serviceName || t("bulkImport.recognitionFailed")}
              </ServiceNameText>
            )}
          </ServiceNameContainer>

          <ActionButtons>
            {isEditingInline ? (
              <>
                {/* 저장 버튼 */}
                <ActionButton
                  onPress={handleSaveEdit}
                  style={{ backgroundColor: "#007AFF20" }}
                  accessibilityLabel={t("common.save")}
                  accessibilityHint="편집한 구독 정보를 저장합니다"
                  accessibilityRole="button"
                >
                  <Ionicons name="checkmark" size={20} color="#007AFF" />
                </ActionButton>
                {/* 취소 버튼 */}
                <ActionButton
                  onPress={handleCancelEdit}
                  style={{ backgroundColor: theme.text + "10" }}
                  accessibilityLabel={t("common.cancel")}
                  accessibilityHint="편집을 취소하고 이전 상태로 돌아갑니다"
                  accessibilityRole="button"
                >
                  <Ionicons name="close" size={20} color={theme.text} />
                </ActionButton>
              </>
            ) : (
              <>
                {/* 편집 버튼 */}
                <ActionButton
                  onPress={handleStartEdit}
                  style={{ backgroundColor: theme.text + "10" }}
                  accessibilityLabel={t("bulkImport.editSubscription")}
                  accessibilityHint="구독 정보를 편집합니다"
                  accessibilityRole="button"
                >
                  <Ionicons
                    name="create-outline"
                    size={20}
                    color={theme.text}
                  />
                </ActionButton>
                {/* 삭제 버튼 */}
                <ActionButton
                  onPress={handleDelete}
                  style={{ backgroundColor: "#FF3B3020" }}
                  accessibilityLabel={t("bulkImport.deleteSubscription")}
                  accessibilityHint="이 구독 항목을 삭제합니다"
                  accessibilityRole="button"
                >
                  <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                </ActionButton>
              </>
            )}
          </ActionButtons>
        </ItemHeader>

        {/* 가격 */}
        <PriceContainer>
          {isEditingInline ? (
            <PriceInput
              value={editedPrice}
              onChangeText={setEditedPrice}
              placeholder={t("addSubscription.price")}
              placeholderTextColor={theme.text + "50"}
              keyboardType="numeric"
              style={{
                color: theme.text,
                backgroundColor: theme.bg,
              }}
              accessibilityLabel={t("addSubscription.price")}
              accessibilityHint="구독 서비스의 가격을 입력하세요"
            />
          ) : (
            <PriceText
              style={{ color: theme.textSecondary }}
              accessibilityLabel={`가격: ${
                typeof item.price === "string"
                  ? item.price
                  : item.price.toLocaleString()
              } ${item.currency || "KRW"}`}
            >
              {typeof item.price === "string"
                ? item.price
                : item.price.toLocaleString()}{" "}
              {item.currency || "KRW"}
            </PriceText>
          )}
        </PriceContainer>

        {/* 인식 실패 배지 */}
        {item.isFailed && !isEditingInline && (
          <FailedBadge>
            <FailedBadgeText>
              {t("bulkImport.recognitionFailed")}
            </FailedBadgeText>
          </FailedBadge>
        )}

        {/* 오류 메시지 */}
        {item.hasError && !isEditingInline && (
          <ErrorText>{t("bulkImport.validationErrorMessage")}</ErrorText>
        )}
      </ItemContainer>
    </Animated.View>
  );
}
