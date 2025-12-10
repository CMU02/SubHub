import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";

import { useColors } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import { createSubscription } from "../services/subscriptionService";
import { useTranslation } from "../hooks/useTranslation";
import { getIconById } from "../components/Icons";
import { clampedSize, _spacing, _borderRadius } from "../utils/responsive";

// 화면 크기 가져오기
const { width: WIDTH, height: HEIGHT } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _formPadding = _spacing * 1.67; // 20px → 반응형
const _sectionPadding = _spacing * 1.67; // 20px → 반응형
const _sectionMarginBottom = _spacing * 1.33; // 16px → 반응형
const _inputPaddingVertical = _spacing * 1.17; // 14px → 반응형
const _inputPaddingHorizontal = _spacing * 1.33; // 16px → 반응형
const _inputBorderRadius = _borderRadius * 0.75; // 12px → 반응형
const _colorButtonSize = clampedSize(WIDTH * 0.14, 44, 64); // 56px → 반응형 (최소 44px, 최대 64px)
const _modalMaxHeight = HEIGHT * 0.6; // 500px → 화면 높이의 60%

// Styled Components
const Container = styled(View)`
  flex: 1;
`;

const ContentContainer = styled(ScrollView)`
  flex: 1;
`;

const FormContainer = styled(View)`
  padding: ${_formPadding}px;
`;

const SectionCard = styled(View)`
  border-radius: ${_borderRadius}px;
  padding: ${_sectionPadding}px;
  margin-bottom: ${_sectionMarginBottom}px;
`;

const SectionTitle = styled(Text)`
  font-family: Paperlogy-Bold;
  font-size: 18px;
  margin-bottom: 16px;
`;

const InputGroup = styled(View)`
  margin-bottom: 16px;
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
  padding: ${_inputPaddingVertical}px ${_inputPaddingHorizontal}px;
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
  padding: 20px;
`;

const SaveButton = styled(TouchableOpacity)`
  padding: 18px;
  border-radius: 16px;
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
`;

const PickerButton = styled(TouchableOpacity)`
  flex-direction: row;
  align-items: center;
  border-radius: ${_inputBorderRadius}px;
  padding: ${_inputPaddingVertical}px ${_inputPaddingHorizontal}px;
  border-width: 1.5px;
`;

const PickerButtonContent = styled(View)`
  flex: 1;
  flex-direction: row;
  align-items: center;
`;

const PickerButtonText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
  flex: 1;
  margin-left: 12px;
`;

const ModalOverlay = styled(View)`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.6);
  justify-content: flex-end;
`;

const ModalContent = styled(View)`
  border-top-left-radius: ${_borderRadius * 1.5}px;
  border-top-right-radius: ${_borderRadius * 1.5}px;
  padding-bottom: 34px;
  max-height: ${_modalMaxHeight}px;
`;

const ModalHeader = styled(View)`
  padding: 24px 20px 16px;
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

const OptionButton = styled(TouchableOpacity)`
  padding: 18px 20px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`;

const OptionText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
  flex: 1;
`;

const Divider = styled(View)`
  height: 1px;
  opacity: 0.1;
`;

const ColorGrid = styled(View)`
  padding: 20px;
`;

const ColorRow = styled(View)`
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 16px;
`;

const ColorButton = styled(TouchableOpacity)`
  width: ${_colorButtonSize}px;
  height: ${_colorButtonSize}px;
  border-radius: ${_colorButtonSize / 2}px;
  align-items: center;
  justify-content: center;
`;

const CustomColorSection = styled(View)`
  padding: 0 20px 20px;
  border-top-width: 1px;
  padding-top: 20px;
`;

const CustomColorLabel = styled(Text)`
  font-family: Paperlogy-Medium;
  font-size: 14px;
  margin-bottom: 12px;
`;

const CustomColorInput = styled(TextInput)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
  padding: ${_inputPaddingVertical}px ${_inputPaddingHorizontal}px;
  border-radius: ${_inputBorderRadius}px;
  border-width: 1.5px;
`;

const DisclaimerContainer = styled(View)`
  margin-bottom: ${_sectionMarginBottom}px;
`;

const DisclaimerText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 13px;
  line-height: 18px;
  opacity: 0.7;
`;

export default function AddSubscription() {
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const route = useRoute<RouteProp<MainStackList, "AddSubscription">>();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  // State - route params에서 초기값 설정
  const [serviceName, setServiceName] = useState<string>(
    route.params?.serviceName || ""
  );
  const [price, setPrice] = useState<string>(
    route.params?.price ? String(route.params.price) : ""
  );
  const [currency, setCurrency] = useState<string>(
    route.params?.currency || "KRW"
  );
  const [category, setCategory] = useState<string>("");
  const [customCategory, setCustomCategory] = useState<string>("");
  const [billingCycle, setBillingCycle] = useState<string>("monthly");
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [billingDate, setBillingDate] = useState<string>("1");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedColor, setSelectedColor] = useState<string>("#007AFF");
  const [selectedIcon, setSelectedIcon] = useState<string>("play");
  const [customColorInput, setCustomColorInput] = useState<string>("");

  // IconSelection에서 돌아올 때 선택된 아이콘 업데이트
  useEffect(() => {
    if (route.params?.selectedIconId) {
      setSelectedIcon(route.params.selectedIconId);
    }
  }, [route.params?.selectedIconId]);

  // 모달 상태
  const [showCurrencyModal, setShowCurrencyModal] = useState<boolean>(false);
  const [showCategoryModal, setShowCategoryModal] = useState<boolean>(false);
  const [showBillingCycleModal, setShowBillingCycleModal] =
    useState<boolean>(false);
  const [showPaymentMethodModal, setShowPaymentMethodModal] =
    useState<boolean>(false);
  const [showColorModal, setShowColorModal] = useState<boolean>(false);

  // 선택 옵션들
  const currencies = [
    { value: "KRW", label: t("addSubscription.currencies.KRW") },
    { value: "USD", label: t("addSubscription.currencies.USD") },
    { value: "EUR", label: t("addSubscription.currencies.EUR") },
    { value: "JPY", label: t("addSubscription.currencies.JPY") },
  ];

  const categories = [
    { value: "streaming", label: t("addSubscription.categories.streaming") },
    { value: "music", label: t("addSubscription.categories.music") },
    { value: "cloud", label: t("addSubscription.categories.cloud") },
    {
      value: "productivity",
      label: t("addSubscription.categories.productivity"),
    },
    { value: "shopping", label: t("addSubscription.categories.shopping") },
    { value: "other", label: t("addSubscription.categories.other") },
  ];

  const billingCycles = [
    { value: "monthly", label: t("addSubscription.cycles.monthly") },
    { value: "yearly", label: t("addSubscription.cycles.yearly") },
    { value: "weekly", label: t("addSubscription.cycles.weekly") },
  ];

  const paymentMethods = [
    {
      value: "credit_card",
      label: t("addSubscription.paymentMethods.credit_card"),
    },
    {
      value: "debit_card",
      label: t("addSubscription.paymentMethods.debit_card"),
    },
    {
      value: "bank_transfer",
      label: t("addSubscription.paymentMethods.bank_transfer"),
    },
    { value: "mobile", label: t("addSubscription.paymentMethods.mobile") },
    { value: "other", label: t("addSubscription.paymentMethods.other") },
  ];

  // 라벨 가져오기 헬퍼 함수
  const getCurrencyLabel = () =>
    currencies.find((c) => c.value === currency)?.label ||
    t("addSubscription.selectCurrency");
  const getCategoryLabel = () => {
    if (category === "other" && customCategory) {
      return customCategory;
    }
    return (
      categories.find((c) => c.value === category)?.label ||
      t("addSubscription.selectCategory")
    );
  };
  const getBillingCycleLabel = () =>
    billingCycles.find((c) => c.value === billingCycle)?.label ||
    t("addSubscription.paymentCycle");
  const getPaymentMethodLabel = () =>
    paymentMethods.find((p) => p.value === paymentMethod)?.label ||
    t("addSubscription.selectPaymentMethod");

  // 유효성 검증 함수
  const validateForm = (): boolean => {
    // 서비스 이름 검증
    if (!serviceName || serviceName.trim() === "") {
      Alert.alert(t("common.error"), t("errors.generic"));
      return false;
    }

    // 요금 검증 - 쉼표 제거 후 숫자로 변환
    const cleanedPrice = price.replace(/[,]/g, "");
    const priceNumber = parseFloat(cleanedPrice);
    if (!price || isNaN(priceNumber) || priceNumber <= 0) {
      Alert.alert(t("common.error"), t("errors.generic"));
      return false;
    }

    // 결제일 검증
    const billingDateNum = parseInt(billingDate);
    if (
      !billingDate ||
      isNaN(billingDateNum) ||
      billingDateNum < 1 ||
      billingDateNum > 31
    ) {
      Alert.alert(t("common.error"), t("errors.generic"));
      return false;
    }

    return true;
  };

  // 저장 핸들러 (Requirements 9.3, 9.4, 9.5, 9.6, 10.1)
  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      // 쉼표 제거 후 숫자로 변환
      const cleanedPrice = price.replace(/[,]/g, "");

      // 카테고리 값 결정 (기타인 경우 커스텀 카테고리 사용)
      const finalCategory =
        category === "other" && customCategory
          ? customCategory
          : category || undefined;

      // SubscriptionService.createSubscription() 호출
      const response = await createSubscription({
        serviceName: serviceName.trim(),
        price: parseFloat(cleanedPrice),
        currency: currency,
        category: finalCategory,
        billingCycle: billingCycle,
        paymentMethod: paymentMethod || undefined,
        paymentDate: parseInt(billingDate),
        color: selectedColor,
        icon: selectedIcon,
      });

      if (!response.success) {
        // 오류 상태 처리
        Alert.alert(t("common.error"), response.error || t("errors.generic"));
        setIsLoading(false);
        return;
      }

      // 성공 시 Home 화면으로 네비게이션
      Alert.alert(t("common.success"), t("toast.subscriptionAdded"), [
        {
          text: t("common.ok"),
          onPress: () => {
            navigation.navigate("Home");
          },
        },
      ]);
    } catch (error: any) {
      console.error("구독 저장 오류:", error);
      Alert.alert(t("common.error"), t("errors.generic"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ContentContainer
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <FormContainer>
            {/* OCR 인식 안내 문구 - OCR 결과가 있을 때만 표시 */}
            {route.params?.parsedTexts &&
              route.params.parsedTexts.length > 0 && (
                <DisclaimerContainer>
                  <DisclaimerText style={{ color: theme.text }}>
                    {t("ocr.disclaimer")}
                  </DisclaimerText>
                </DisclaimerContainer>
              )}

            {/* 기본 정보 섹션 */}
            <SectionCard
              style={{
                backgroundColor: theme.bg,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <SectionTitle style={{ color: theme.text }}>
                {t("addSubscription.basicInfo")}
              </SectionTitle>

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
                    placeholder={t("addSubscription.serviceNamePlaceholder")}
                    placeholderTextColor={theme.text + "50"}
                    style={{ color: theme.text }}
                  />
                </InputContainer>
              </InputGroup>

              {/* 카테고리 선택 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>
                  {t("addSubscription.category")}
                </Label>
                <PickerButton
                  onPress={() => setShowCategoryModal(true)}
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <PickerButtonContent>
                    <Ionicons
                      name="grid-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                    <PickerButtonText
                      style={{
                        color: category ? theme.text : theme.text + "50",
                      }}
                    >
                      {getCategoryLabel()}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              </InputGroup>

              {/* 기타 카테고리 입력 */}
              {category === "other" && (
                <InputGroup>
                  <Label style={{ color: theme.text }}>
                    {t("addSubscription.categoryName")}
                  </Label>
                  <InputContainer
                    style={{
                      backgroundColor: theme.bg,
                      borderColor: "#007AFF40",
                    }}
                  >
                    <InputIcon>
                      <Ionicons
                        name="create-outline"
                        size={20}
                        color="#007AFF"
                      />
                    </InputIcon>
                    <StyledTextInput
                      value={customCategory}
                      onChangeText={setCustomCategory}
                      placeholder={t("addSubscription.categoryPlaceholder")}
                      placeholderTextColor={theme.text + "50"}
                      style={{ color: theme.text }}
                    />
                  </InputContainer>
                </InputGroup>
              )}
            </SectionCard>

            {/* 디자인 섹션 */}
            <SectionCard
              style={{
                backgroundColor: theme.bg,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <SectionTitle style={{ color: theme.text }}>
                {t("design.title")}
              </SectionTitle>

              {/* 색상 선택 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>
                  {t("design.pointColor")}
                </Label>
                <PickerButton
                  onPress={() => setShowColorModal(true)}
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <PickerButtonContent>
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: selectedColor,
                        marginRight: 12,
                      }}
                    />
                    <PickerButtonText style={{ color: theme.text }}>
                      {t("design.selectedColor")}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              </InputGroup>

              {/* 아이콘 선택 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>{t("design.icon")}</Label>
                <PickerButton
                  onPress={() =>
                    navigation.navigate("IconSelection", {
                      selectedIconId: selectedIcon,
                    })
                  }
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <PickerButtonContent>
                    {(() => {
                      const icon = getIconById(selectedIcon);
                      if (icon) {
                        const IconComponent = icon.Icon;
                        return (
                          <View style={{ marginRight: 12 }}>
                            <IconComponent size={24} color={icon.color} />
                          </View>
                        );
                      }
                      return null;
                    })()}
                    <PickerButtonText style={{ color: theme.text }}>
                      {getIconById(selectedIcon)?.name ||
                        t("design.selectIconTitle")}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              </InputGroup>
            </SectionCard>

            {/* 요금 정보 섹션 */}
            <SectionCard
              style={{
                backgroundColor: theme.bg,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <SectionTitle style={{ color: theme.text }}>
                {t("addSubscription.pricingInfo")}
              </SectionTitle>

              {/* 요금 입력 */}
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
                    placeholder={t("addSubscription.pricePlaceholder")}
                    placeholderTextColor={theme.text + "50"}
                    style={{ color: theme.text }}
                  />
                </InputContainer>
              </InputGroup>

              {/* 통화 선택 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>
                  {t("addSubscription.currency")}
                </Label>
                <PickerButton
                  onPress={() => setShowCurrencyModal(true)}
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <PickerButtonContent>
                    <Ionicons
                      name="globe-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                    <PickerButtonText style={{ color: theme.text }}>
                      {getCurrencyLabel()}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              </InputGroup>
            </SectionCard>

            {/* 결제 정보 섹션 */}
            <SectionCard
              style={{
                backgroundColor: theme.bg,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <SectionTitle style={{ color: theme.text }}>
                {t("addSubscription.paymentInfo")}
              </SectionTitle>

              {/* 결제 주기 선택 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>
                  {t("addSubscription.paymentCycle")}
                </Label>
                <PickerButton
                  onPress={() => setShowBillingCycleModal(true)}
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <PickerButtonContent>
                    <Ionicons
                      name="calendar-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                    <PickerButtonText style={{ color: theme.text }}>
                      {getBillingCycleLabel()}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              </InputGroup>

              {/* 결제일 입력 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>
                  {t("addSubscription.monthlyPaymentDate")}
                </Label>
                <InputContainer
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <InputIcon>
                    <Ionicons
                      name="today-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                  </InputIcon>
                  <StyledTextInput
                    value={billingDate}
                    onChangeText={setBillingDate}
                    placeholder={t("addSubscription.paymentDatePlaceholder")}
                    placeholderTextColor={theme.text + "50"}
                    keyboardType="numeric"
                    style={{ color: theme.text }}
                  />
                </InputContainer>
              </InputGroup>

              {/* 결제 수단 선택 */}
              <InputGroup>
                <Label style={{ color: theme.text }}>
                  {t("addSubscription.paymentMethod")}
                </Label>
                <PickerButton
                  onPress={() => setShowPaymentMethodModal(true)}
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.text + "20",
                  }}
                >
                  <PickerButtonContent>
                    <Ionicons
                      name="card-outline"
                      size={20}
                      color={theme.text + "80"}
                    />
                    <PickerButtonText
                      style={{
                        color: paymentMethod ? theme.text : theme.text + "50",
                      }}
                    >
                      {getPaymentMethodLabel()}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              </InputGroup>
            </SectionCard>
          </FormContainer>
        </ContentContainer>

        {/* 저장 버튼 */}
        <ButtonContainer style={{ paddingBottom: insets.bottom }}>
          <SaveButton
            disabled={isLoading}
            onPress={handleSave}
            style={{
              backgroundColor: isLoading ? theme.text + "50" : "#007AFF",
              opacity: isLoading ? 0.6 : 1,
              shadowColor: "#007AFF",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 5,
            }}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={24} color="white" />
                <ButtonText>{t("addSubscription.saveButton")}</ButtonText>
              </>
            )}
          </SaveButton>
        </ButtonContainer>
      </KeyboardAvoidingView>

      {/* 로딩 오버레이 */}
      {isLoading && (
        <LoadingOverlay>
          <ActivityIndicator size="large" color="white" />
        </LoadingOverlay>
      )}

      {/* 통화 선택 모달 */}
      <Modal
        visible={showCurrencyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCurrencyModal(false)}
      >
        <ModalOverlay>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowCurrencyModal(false)}
          />
          <ModalContent style={{ backgroundColor: theme.bg }}>
            <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
              <ModalTitle style={{ color: theme.text }}>
                {t("addSubscription.selectCurrency")}
              </ModalTitle>
              <ModalCloseButton onPress={() => setShowCurrencyModal(false)}>
                <ModalCloseText>{t("common.close")}</ModalCloseText>
              </ModalCloseButton>
            </ModalHeader>
            <ScrollView>
              {currencies.map((item, index) => (
                <View key={item.value}>
                  <OptionButton
                    onPress={() => {
                      setCurrency(item.value);
                      setShowCurrencyModal(false);
                    }}
                  >
                    <OptionText
                      style={{
                        color: theme.text,
                        fontFamily:
                          currency === item.value
                            ? "Paperlogy-SemiBold"
                            : "Paperlogy-Regular",
                      }}
                    >
                      {item.label}
                    </OptionText>
                    {currency === item.value && (
                      <Ionicons
                        name="checkmark-circle"
                        size={24}
                        color="#007AFF"
                      />
                    )}
                  </OptionButton>
                  {index < currencies.length - 1 && (
                    <Divider style={{ backgroundColor: theme.text }} />
                  )}
                </View>
              ))}
            </ScrollView>
          </ModalContent>
        </ModalOverlay>
      </Modal>

      {/* 카테고리 선택 모달 */}
      <Modal
        visible={showCategoryModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryModal(false)}
      >
        <ModalOverlay>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowCategoryModal(false)}
          />
          <ModalContent style={{ backgroundColor: theme.bg }}>
            <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
              <ModalTitle style={{ color: theme.text }}>
                {t("addSubscription.selectCategory")}
              </ModalTitle>
              <ModalCloseButton onPress={() => setShowCategoryModal(false)}>
                <ModalCloseText>{t("common.close")}</ModalCloseText>
              </ModalCloseButton>
            </ModalHeader>
            <ScrollView>
              {categories.map((item, index) => (
                <View key={item.value}>
                  <OptionButton
                    onPress={() => {
                      setCategory(item.value);
                      setShowCategoryModal(false);
                    }}
                  >
                    <OptionText
                      style={{
                        color: theme.text,
                        fontFamily:
                          category === item.value
                            ? "Paperlogy-SemiBold"
                            : "Paperlogy-Regular",
                      }}
                    >
                      {item.label}
                    </OptionText>
                    {category === item.value && (
                      <Ionicons
                        name="checkmark-circle"
                        size={24}
                        color="#007AFF"
                      />
                    )}
                  </OptionButton>
                  {index < categories.length - 1 && (
                    <Divider style={{ backgroundColor: theme.text }} />
                  )}
                </View>
              ))}
            </ScrollView>
          </ModalContent>
        </ModalOverlay>
      </Modal>

      {/* 결제 주기 선택 모달 */}
      <Modal
        visible={showBillingCycleModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBillingCycleModal(false)}
      >
        <ModalOverlay>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowBillingCycleModal(false)}
          />
          <ModalContent style={{ backgroundColor: theme.bg }}>
            <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
              <ModalTitle style={{ color: theme.text }}>
                {t("addSubscription.paymentCycle")}
              </ModalTitle>
              <ModalCloseButton onPress={() => setShowBillingCycleModal(false)}>
                <ModalCloseText>{t("common.close")}</ModalCloseText>
              </ModalCloseButton>
            </ModalHeader>
            <ScrollView>
              {billingCycles.map((item, index) => (
                <View key={item.value}>
                  <OptionButton
                    onPress={() => {
                      setBillingCycle(item.value);
                      setShowBillingCycleModal(false);
                    }}
                  >
                    <OptionText
                      style={{
                        color: theme.text,
                        fontFamily:
                          billingCycle === item.value
                            ? "Paperlogy-SemiBold"
                            : "Paperlogy-Regular",
                      }}
                    >
                      {item.label}
                    </OptionText>
                    {billingCycle === item.value && (
                      <Ionicons
                        name="checkmark-circle"
                        size={24}
                        color="#007AFF"
                      />
                    )}
                  </OptionButton>
                  {index < billingCycles.length - 1 && (
                    <Divider style={{ backgroundColor: theme.text }} />
                  )}
                </View>
              ))}
            </ScrollView>
          </ModalContent>
        </ModalOverlay>
      </Modal>

      {/* 결제 수단 선택 모달 */}
      <Modal
        visible={showPaymentMethodModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPaymentMethodModal(false)}
      >
        <ModalOverlay>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowPaymentMethodModal(false)}
          />
          <ModalContent style={{ backgroundColor: theme.bg }}>
            <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
              <ModalTitle style={{ color: theme.text }}>
                {t("addSubscription.selectPaymentMethod")}
              </ModalTitle>
              <ModalCloseButton
                onPress={() => setShowPaymentMethodModal(false)}
              >
                <ModalCloseText>{t("common.close")}</ModalCloseText>
              </ModalCloseButton>
            </ModalHeader>
            <ScrollView>
              {paymentMethods.map((item, index) => (
                <View key={item.value}>
                  <OptionButton
                    onPress={() => {
                      setPaymentMethod(item.value);
                      setShowPaymentMethodModal(false);
                    }}
                  >
                    <OptionText
                      style={{
                        color: theme.text,
                        fontFamily:
                          paymentMethod === item.value
                            ? "Paperlogy-SemiBold"
                            : "Paperlogy-Regular",
                      }}
                    >
                      {item.label}
                    </OptionText>
                    {paymentMethod === item.value && (
                      <Ionicons
                        name="checkmark-circle"
                        size={24}
                        color="#007AFF"
                      />
                    )}
                  </OptionButton>
                  {index < paymentMethods.length - 1 && (
                    <Divider style={{ backgroundColor: theme.text }} />
                  )}
                </View>
              ))}
            </ScrollView>
          </ModalContent>
        </ModalOverlay>
      </Modal>

      {/* 색상 선택 모달 */}
      <Modal
        visible={showColorModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowColorModal(false)}
      >
        <ModalOverlay>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowColorModal(false)}
          />
          <ModalContent
            style={{ backgroundColor: theme.bg, maxHeight: HEIGHT * 0.7 }}
          >
            <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
              <ModalTitle style={{ color: theme.text }}>
                {t("design.selectColorTitle")}
              </ModalTitle>
              <ModalCloseButton onPress={() => setShowColorModal(false)}>
                <ModalCloseText>{t("common.close")}</ModalCloseText>
              </ModalCloseButton>
            </ModalHeader>
            <ScrollView>
              <ColorGrid>
                <ColorRow>
                  {["#007AFF", "#FF3B30", "#34C759", "#FF9500", "#AF52DE"].map(
                    (color) => (
                      <ColorButton
                        key={color}
                        onPress={() => {
                          setSelectedColor(color);
                          setCustomColorInput("");
                        }}
                        style={{
                          backgroundColor: color,
                          borderWidth: selectedColor === color ? 3 : 0,
                          borderColor: theme.text,
                        }}
                      >
                        {selectedColor === color && (
                          <Ionicons name="checkmark" size={28} color="white" />
                        )}
                      </ColorButton>
                    )
                  )}
                </ColorRow>
                <ColorRow>
                  {["#FF2D55", "#5856D6", "#00C7BE", "#FFD60A", "#8E8E93"].map(
                    (color) => (
                      <ColorButton
                        key={color}
                        onPress={() => {
                          setSelectedColor(color);
                          setCustomColorInput("");
                        }}
                        style={{
                          backgroundColor: color,
                          borderWidth: selectedColor === color ? 3 : 0,
                          borderColor: theme.text,
                        }}
                      >
                        {selectedColor === color && (
                          <Ionicons name="checkmark" size={28} color="white" />
                        )}
                      </ColorButton>
                    )
                  )}
                </ColorRow>
              </ColorGrid>
              <CustomColorSection style={{ borderTopColor: theme.text + "20" }}>
                <CustomColorLabel style={{ color: theme.text }}>
                  {t("design.customColor")}
                </CustomColorLabel>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <CustomColorInput
                      value={customColorInput}
                      onChangeText={setCustomColorInput}
                      placeholder={t("design.customColorPlaceholder")}
                      placeholderTextColor={theme.text + "50"}
                      style={{
                        backgroundColor: theme.surface,
                        borderColor: theme.text + "20",
                        color: theme.text,
                      }}
                      maxLength={7}
                      autoCapitalize="characters"
                    />
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      const hexRegex = /^#[0-9A-F]{6}$/i;
                      if (hexRegex.test(customColorInput)) {
                        setSelectedColor(customColorInput);
                        setShowColorModal(false);
                      } else {
                        Alert.alert(
                          t("common.error"),
                          t("design.invalidColorError")
                        );
                      }
                    }}
                    style={{
                      backgroundColor: "#007AFF",
                      paddingHorizontal: 20,
                      borderRadius: 12,
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        color: "white",
                        fontFamily: "Paperlogy-SemiBold",
                        fontSize: 16,
                      }}
                    >
                      {t("design.apply")}
                    </Text>
                  </TouchableOpacity>
                </View>
              </CustomColorSection>
            </ScrollView>
          </ModalContent>
        </ModalOverlay>
      </Modal>
    </Container>
  );
}
