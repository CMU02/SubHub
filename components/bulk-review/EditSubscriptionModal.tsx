import { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  Alert,
  Dimensions,
} from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../../context/ThemeProvider";
import { ReviewItem, ParsedSubscription } from "../../types/Subscription";
import { useTranslation } from "../../hooks/useTranslation";
import { _spacing, _borderRadius } from "../../utils/responsive";

// 화면 크기 가져오기
const { width: WIDTH, height: HEIGHT } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _modalBorderRadius = _borderRadius * 1.5; // 24px → 반응형
const _modalMaxHeight = HEIGHT * 0.6; // 500px → 화면 높이의 60%
const _headerPadding = _spacing * 2; // 24px → 반응형
const _headerPaddingBottom = _spacing * 1.33; // 16px → 반응형
const _formPadding = _spacing * 1.67; // 20px → 반응형
const _inputPadding = _spacing * 1.17; // 14px → 반응형
const _inputPaddingHorizontal = _spacing * 1.33; // 16px → 반응형
const _inputBorderRadius = _borderRadius * 0.75; // 12px → 반응형
const _buttonPadding = _spacing * 1.33; // 16px → 반응형
const _buttonBorderRadius = _borderRadius * 0.75; // 12px → 반응형

// Styled Components
const ModalOverlay = styled(View)`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.6);
  justify-content: flex-end;
`;

const ModalContent = styled(View)`
  border-top-left-radius: ${_modalBorderRadius}px;
  border-top-right-radius: ${_modalBorderRadius}px;
  padding-bottom: 34px;
  max-height: ${_modalMaxHeight}px;
`;

const ModalHeader = styled(View)`
  padding: ${_headerPadding}px ${_formPadding}px ${_headerPaddingBottom}px;
  border-bottom-width: 1px;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
`;

const ModalTitle = styled(Text)`
  font-family: Paperlogy-Bold;
  font-size: 20px;
`;

const ModalCloseButton = styled(TouchableOpacity)`
  padding: 8px;
  border-radius: 20px;
`;

const ModalCloseText = styled(Text)`
  font-family: Paperlogy-SemiBold;
  font-size: 16px;
  color: #007aff;
`;

const FormContainer = styled(ScrollView)`
  padding: ${_formPadding}px;
`;

const InputGroup = styled(View)`
  margin-bottom: ${_formPadding}px;
`;

const Label = styled(Text)`
  font-family: Paperlogy-Medium;
  font-size: 14px;
  margin-bottom: 8px;
  opacity: 0.7;
`;

const InputContainer = styled(View)`
  flex-direction: row;
  align-items: center;
  border-radius: ${_inputBorderRadius}px;
  padding: ${_inputPadding}px ${_inputPaddingHorizontal}px;
  border-width: 1.5px;
`;

const InputIcon = styled(View)`
  margin-right: 12px;
`;

const StyledTextInput = styled(TextInput)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
  flex: 1;
`;

const ButtonContainer = styled(View)`
  padding: 0 ${_formPadding}px ${_formPadding}px;
  gap: ${_spacing}px;
`;

const SaveButton = styled(TouchableOpacity)`
  padding: ${_buttonPadding}px;
  border-radius: ${_buttonBorderRadius}px;
  align-items: center;
  justify-content: center;
  flex-direction: row;
  background-color: #007aff;
`;

const CancelButton = styled(TouchableOpacity)`
  padding: ${_buttonPadding}px;
  border-radius: ${_buttonBorderRadius}px;
  align-items: center;
  justify-content: center;
  border-width: 1.5px;
`;

const ButtonText = styled(Text)`
  font-family: Paperlogy-SemiBold;
  font-size: 16px;
`;

interface EditSubscriptionModalProps {
  visible: boolean;
  item: ReviewItem | null;
  onClose: () => void;
  onSave: (updates: Partial<ParsedSubscription>) => void;
}

export default function EditSubscriptionModal({
  visible,
  item,
  onClose,
  onSave,
}: EditSubscriptionModalProps) {
  const theme = useColors();
  const { t } = useTranslation();

  const [serviceName, setServiceName] = useState<string>("");
  const [price, setPrice] = useState<string>("");

  // item이 변경될 때마다 폼 초기화
  useEffect(() => {
    if (item) {
      setServiceName(item.serviceName || "");
      setPrice(
        typeof item.price === "string" ? item.price : String(item.price)
      );
    }
  }, [item]);

  // 저장 핸들러
  const handleSave = () => {
    const trimmedName = serviceName.trim();
    const cleanedPrice = price.replace(/[,]/g, "");
    const priceNumber = parseFloat(cleanedPrice);

    // 유효성 검증
    if (!trimmedName) {
      Alert.alert(
        t("common.error"),
        t("subscriptionDetail.validation.serviceNameRequired")
      );
      return;
    }

    if (isNaN(priceNumber) || priceNumber <= 0) {
      Alert.alert(
        t("common.error"),
        t("subscriptionDetail.validation.invalidPrice")
      );
      return;
    }

    // 업데이트 전달
    onSave({
      serviceName: trimmedName,
      price: priceNumber,
    });

    // 모달 닫기
    onClose();
  };

  // 취소 핸들러
  const handleCancel = () => {
    // 폼 초기화
    if (item) {
      setServiceName(item.serviceName || "");
      setPrice(
        typeof item.price === "string" ? item.price : String(item.price)
      );
    }
    onClose();
  };

  if (!item) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleCancel}
    >
      <ModalOverlay>
        <TouchableOpacity
          style={{ flex: 1 }}
          activeOpacity={1}
          onPress={handleCancel}
        />
        <ModalContent style={{ backgroundColor: theme.bg }}>
          {/* 헤더 */}
          <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
            <ModalTitle style={{ color: theme.text }}>
              {t("bulkImport.editSubscription")}
            </ModalTitle>
            <ModalCloseButton
              onPress={handleCancel}
              accessibilityLabel={t("common.close")}
              accessibilityHint="모달을 닫고 이전 화면으로 돌아갑니다"
              accessibilityRole="button"
            >
              <ModalCloseText>{t("common.close")}</ModalCloseText>
            </ModalCloseButton>
          </ModalHeader>

          {/* 폼 */}
          <FormContainer
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* 서비스 이름 입력 */}
            <InputGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.serviceName")}
              </Label>
              <InputContainer
                style={{
                  backgroundColor: theme.bg,
                  borderColor: theme.text + "20",
                }}
              >
                <InputIcon>
                  <Ionicons
                    name="apps-outline"
                    size={20}
                    color={theme.text + "80"}
                  />
                </InputIcon>
                <StyledTextInput
                  value={serviceName}
                  onChangeText={setServiceName}
                  placeholder={t("bulkImport.serviceNamePlaceholder")}
                  placeholderTextColor={theme.text + "50"}
                  style={{ color: theme.text }}
                  autoFocus
                  accessibilityLabel={t("addSubscription.serviceName")}
                  accessibilityHint="구독 서비스의 이름을 입력하세요"
                />
              </InputContainer>
            </InputGroup>

            {/* 금액 입력 */}
            <InputGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.price")}
              </Label>
              <InputContainer
                style={{
                  backgroundColor: theme.bg,
                  borderColor: theme.text + "20",
                }}
              >
                <InputIcon>
                  <Ionicons
                    name="cash-outline"
                    size={20}
                    color={theme.text + "80"}
                  />
                </InputIcon>
                <StyledTextInput
                  value={price}
                  onChangeText={setPrice}
                  placeholder={t("bulkImport.pricePlaceholder")}
                  placeholderTextColor={theme.text + "50"}
                  keyboardType="numeric"
                  style={{ color: theme.text }}
                  accessibilityLabel={t("addSubscription.price")}
                  accessibilityHint="구독 서비스의 가격을 입력하세요"
                />
              </InputContainer>
            </InputGroup>
          </FormContainer>

          {/* 버튼 */}
          <ButtonContainer>
            <SaveButton
              onPress={handleSave}
              accessibilityLabel={t("common.save")}
              accessibilityHint="편집한 구독 정보를 저장합니다"
              accessibilityRole="button"
            >
              <Ionicons name="checkmark-circle" size={20} color="white" />
              <ButtonText style={{ color: "white", marginLeft: 8 }}>
                {t("common.save")}
              </ButtonText>
            </SaveButton>
            <CancelButton
              onPress={handleCancel}
              style={{
                backgroundColor: theme.bg,
                borderColor: theme.text + "30",
              }}
              accessibilityLabel={t("common.cancel")}
              accessibilityHint="편집을 취소하고 모달을 닫습니다"
              accessibilityRole="button"
            >
              <ButtonText style={{ color: theme.text }}>
                {t("common.cancel")}
              </ButtonText>
            </CancelButton>
          </ButtonContainer>
        </ModalContent>
      </ModalOverlay>
    </Modal>
  );
}
