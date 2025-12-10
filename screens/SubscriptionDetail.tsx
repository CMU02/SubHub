import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  TextInput,
  Modal,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import { Subscription } from "../types/Subscription";
import { useTranslation } from "../hooks/useTranslation";
import {
  getSubscriptionById,
  updateSubscription,
} from "../services/subscriptionService";
import ErrorView from "../components/home/ErrorView";
import { getIconById } from "../components/Icons";
import { clampedSize, _spacing, _borderRadius } from "../utils/responsive";

// 화면 크기 가져오기
const { width: WIDTH, height: HEIGHT } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _formPadding = _spacing * 1.67; // 20px → 반응형
const _sectionPadding = _spacing * 1.67; // 20px → 반응형
const _sectionMarginBottom = _spacing * 1.33; // 16px → 반응형
const _inputPaddingVertical = _spacing; // 12px → 반응형
const _inputPaddingHorizontal = _spacing * 1.33; // 16px → 반응형
const _inputBorderRadius = _borderRadius * 0.5; // 8px → 반응형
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

const InfoGroup = styled(View)`
  margin-bottom: 16px;
`;

const Label = styled(Text)`
  font-family: Paperlogy-Medium;
  font-size: 14px;
  margin-bottom: 8px;
  opacity: 0.7;
`;

const ValueText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
`;

const LoadingContainer = styled(View)`
  flex: 1;
  justify-content: center;
  align-items: center;
`;

const ActionButtonsContainer = styled(View)`
  padding: 20px;
  padding-bottom: 20px;
  gap: 12px;
`;

const ActionButton = styled(TouchableOpacity)<{
  $bgColor: string;
  disabled?: boolean;
}>`
  background-color: ${(props) => props.$bgColor};
  padding: 16px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
  opacity: ${(props) => (props.disabled ? 0.5 : 1)};
`;

const ActionButtonText = styled(Text)<{ $color: string }>`
  font-family: Paperlogy-SemiBold;
  font-size: 16px;
  color: ${(props) => props.$color};
`;

const InputField = styled(TextInput)<{
  $bgColor: string;
  $textColor: string;
  $borderColor?: string;
}>`
  background-color: ${(props) => props.$bgColor};
  color: ${(props) => props.$textColor};
  font-family: Paperlogy-Regular;
  font-size: 16px;
  padding: ${_inputPaddingVertical}px ${_inputPaddingHorizontal}px;
  border-radius: ${_inputBorderRadius}px;
  border-width: 2px;
  border-color: ${(props) => props.$borderColor || props.$bgColor};
`;

const PickerButton = styled(TouchableOpacity)<{ $borderColor?: string }>`
  flex-direction: row;
  align-items: center;
  border-radius: ${_inputBorderRadius}px;
  padding: ${_inputPaddingVertical}px ${_inputPaddingHorizontal}px;
  border-width: 2px;
  border-color: ${(props) => props.$borderColor || "transparent"};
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
  border-radius: ${_inputBorderRadius * 1.5}px;
  border-width: 1.5px;
`;

export default function SubscriptionDetail() {
  const { isDark, theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const route = useRoute<RouteProp<MainStackList, "SubscriptionDetail">>();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  // Route params에서 subscriptionId 추출
  const { subscriptionId } = route.params;

  // 선택 옵션들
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

  const currencies = [
    { value: "KRW", label: t("addSubscription.currencies.KRW") },
    { value: "USD", label: t("addSubscription.currencies.USD") },
    { value: "EUR", label: t("addSubscription.currencies.EUR") },
    { value: "JPY", label: t("addSubscription.currencies.JPY") },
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

  // 기본 state 정의
  const [originalSubscription, setOriginalSubscription] =
    useState<Subscription | null>(null);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // 편집 중인 데이터
  const [serviceName, setServiceName] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [customCategory, setCustomCategory] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [currency, setCurrency] = useState<string>("KRW");
  const [billingCycle, setBillingCycle] = useState<string>("monthly");
  const [paymentDate, setPaymentDate] = useState<string>("1");
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("#007AFF");
  const [selectedIcon, setSelectedIcon] = useState<string>("play");
  const [customColorInput, setCustomColorInput] = useState<string>("");

  // 모달 상태
  const [showCategoryModal, setShowCategoryModal] = useState<boolean>(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState<boolean>(false);
  const [showBillingCycleModal, setShowBillingCycleModal] =
    useState<boolean>(false);
  const [showPaymentMethodModal, setShowPaymentMethodModal] =
    useState<boolean>(false);
  const [showColorModal, setShowColorModal] = useState<boolean>(false);

  // 에러 상태
  const [loadError, setLoadError] = useState<string | null>(null);

  // 포커스 상태 관리
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // 그림자 스타일 헬퍼 함수
  const getShadowStyle = () => {
    if (isDark) {
      return {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
      };
    }
    return {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 3,
    };
  };

  // 입력 필드 border 색상 헬퍼 함수
  const getInputBorderColor = (fieldName: string) => {
    if (focusedField === fieldName) {
      return "#007AFF";
    }
    return isDark ? "#2C2C2E" : "#F5F5F5";
  };

  // 구독 정보 로드
  useEffect(() => {
    loadSubscription();
  }, [subscriptionId]);

  // 헤더 타이틀 업데이트
  useEffect(() => {
    navigation.setOptions({
      headerTitle: isEditMode
        ? t("subscriptionDetail.editTitle")
        : t("subscriptionDetail.title"),
    });
  }, [isEditMode, navigation, t]);

  // IconSelection에서 돌아올 때 선택된 아이콘 업데이트
  useEffect(() => {
    if (route.params?.selectedIconId) {
      setSelectedIcon(route.params.selectedIconId);
    }
  }, [route.params?.selectedIconId]);

  const loadSubscription = async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const result = await getSubscriptionById(subscriptionId);

      if (!result.success || !result.data) {
        // 에러 타입에 따라 다른 메시지 표시
        const errorMessage = result.error || "";

        // 권한 오류 처리
        if (
          errorMessage.includes("unauthorized") ||
          errorMessage.includes("permission")
        ) {
          setLoadError(t("errors.unauthorized"));
          // 권한 오류 시 홈으로 돌아가기 옵션 제공
          Alert.alert(
            t("common.error"),
            t("subscriptionDetail.unauthorizedAccess"),
            [
              {
                text: t("common.ok"),
                onPress: () => navigation.goBack(),
              },
            ]
          );
          return;
        }

        // 네트워크 오류 처리
        if (
          errorMessage.includes("network") ||
          errorMessage.includes("fetch")
        ) {
          setLoadError(t("errors.network"));
          return;
        }

        // 구독을 찾을 수 없는 경우
        if (
          errorMessage.includes("not found") ||
          errorMessage.includes("404")
        ) {
          setLoadError(t("errors.notFound"));
          return;
        }

        // 기타 오류
        setLoadError(result.error || t("subscriptionDetail.loadingError"));
        return;
      }

      // 원본 데이터 저장
      setOriginalSubscription(result.data);

      // 편집 가능한 state에 데이터 복사
      setServiceName(result.data.serviceName);
      setCategory(result.data.category || "");
      setPrice(result.data.price.toString());
      setCurrency(result.data.currency);
      setBillingCycle(result.data.billingCycle);
      setPaymentDate(
        result.data.paymentDate !== undefined &&
          result.data.paymentDate !== null
          ? result.data.paymentDate.toString()
          : "1"
      );
      setPaymentMethod(result.data.paymentMethod || "");
      setSelectedColor(result.data.color || "#007AFF");
      setSelectedIcon(result.data.icon || "play");
    } catch (error: any) {
      console.error("구독 정보 로드 오류:", error);

      // 네트워크 오류 감지
      if (
        error.message?.includes("network") ||
        error.message?.includes("fetch") ||
        !navigator.onLine
      ) {
        setLoadError(t("errors.network"));
      } else {
        setLoadError(t("subscriptionDetail.loadingError"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 카테고리 번역 가져오기
  const getCategoryLabel = (categoryValue: string): string => {
    if (!categoryValue) return "-";
    return t(`addSubscription.categories.${categoryValue}`) || categoryValue;
  };

  // 통화 번역 가져오기
  const getCurrencyLabel = (currencyValue: string): string => {
    return t(`addSubscription.currencies.${currencyValue}`) || currencyValue;
  };

  // 결제 주기 번역 가져오기
  const getCycleLabel = (cycleValue: string): string => {
    return t(`addSubscription.cycles.${cycleValue}`) || cycleValue;
  };

  // 결제 수단 번역 가져오기
  const getPaymentMethodLabel = (methodValue: string): string => {
    if (!methodValue) return "-";
    return t(`addSubscription.paymentMethods.${methodValue}`) || methodValue;
  };

  // 가격 포맷팅 (쉼표 추가)
  const formatPrice = (priceValue: number): string => {
    return priceValue.toLocaleString();
  };

  // 가격 입력 핸들러 (숫자만 입력, 쉼표 포맷팅)
  const handlePriceChange = (text: string) => {
    // 숫자만 추출
    const numericValue = text.replace(/[^0-9]/g, "");
    setPrice(numericValue);
  };

  // 편집 모드 진입
  const enterEditMode = () => {
    if (!originalSubscription) return;

    // 모든 필드를 state에 복사
    setServiceName(originalSubscription.serviceName);
    setCategory(originalSubscription.category || "");
    setCustomCategory("");
    setPrice(originalSubscription.price.toString());
    setCurrency(originalSubscription.currency);
    setBillingCycle(originalSubscription.billingCycle);
    setPaymentDate(
      originalSubscription.paymentDate !== undefined &&
        originalSubscription.paymentDate !== null
        ? originalSubscription.paymentDate.toString()
        : "1"
    );
    setPaymentMethod(originalSubscription.paymentMethod || "");
    setSelectedColor(originalSubscription.color || "#007AFF");
    setSelectedIcon(originalSubscription.icon || "netflix");
    setCustomColorInput("");

    // 편집 모드로 전환
    setIsEditMode(true);
  };

  // 유효성 검증 함수
  const validateForm = (): boolean => {
    // 서비스 이름 검증 (1-50자)
    if (!serviceName || serviceName.trim().length === 0) {
      Alert.alert(
        t("common.error"),
        t("subscriptionDetail.validation.serviceNameRequired")
      );
      return false;
    }

    if (serviceName.trim().length > 50) {
      Alert.alert(
        t("common.error"),
        t("subscriptionDetail.validation.serviceNameTooLong")
      );
      return false;
    }

    // 가격 검증 (0보다 큰 숫자)
    const priceNumber = parseFloat(price.replace(/[,]/g, ""));
    if (isNaN(priceNumber) || priceNumber <= 0) {
      Alert.alert(
        t("common.error"),
        t("subscriptionDetail.validation.invalidPrice")
      );
      return false;
    }

    // 결제일 검증 (1-31 범위)
    if (paymentDate) {
      const dateNumber = parseInt(paymentDate);
      if (isNaN(dateNumber) || dateNumber < 1 || dateNumber > 31) {
        Alert.alert(
          t("common.error"),
          t("subscriptionDetail.validation.invalidPaymentDate")
        );
        return false;
      }
    }

    return true;
  };

  // 저장 함수
  const handleSave = async () => {
    // 유효성 검증
    if (!validateForm()) {
      return;
    }

    setIsSaving(true);

    try {
      // 저장 진행
      await proceedWithSave();
    } catch (error: any) {
      console.error("저장 중 예외 발생:", error);

      // 네트워크 오류 감지
      if (
        error.message?.includes("network") ||
        error.message?.includes("fetch") ||
        !navigator.onLine
      ) {
        Alert.alert(t("common.error"), t("subscriptionDetail.networkError"), [
          {
            text: t("common.cancel"),
            style: "cancel",
            onPress: () => setIsSaving(false),
          },
          {
            text: t("subscriptionDetail.retry"),
            onPress: () => {
              setIsSaving(false);
              handleSave();
            },
          },
        ]);
      } else {
        Alert.alert(t("common.error"), t("subscriptionDetail.saveError"), [
          {
            text: t("common.ok"),
            onPress: () => setIsSaving(false),
          },
        ]);
      }
    }
  };

  // 실제 저장 로직
  const proceedWithSave = async () => {
    try {
      // 카테고리 값 결정 (기타인 경우 커스텀 카테고리 사용)
      const finalCategory =
        category === "other" && customCategory
          ? customCategory
          : category || undefined;

      // updateSubscription 서비스 함수 호출
      const result = await updateSubscription(subscriptionId, {
        serviceName: serviceName.trim(),
        category: finalCategory,
        price: parseFloat(price.replace(/[,]/g, "")),
        currency,
        billingCycle,
        paymentDate: paymentDate ? parseInt(paymentDate) : undefined,
        paymentMethod: paymentMethod || undefined,
        color: selectedColor,
        icon: selectedIcon,
      });

      if (!result.success) {
        const errorMessage = result.error || "";

        // 권한 오류 처리
        if (
          errorMessage.includes("unauthorized") ||
          errorMessage.includes("permission")
        ) {
          Alert.alert(
            t("common.error"),
            t("subscriptionDetail.unauthorizedUpdate"),
            [
              {
                text: t("common.ok"),
                onPress: () => {
                  setIsSaving(false);
                  navigation.goBack();
                },
              },
            ]
          );
          return;
        }

        // 네트워크 오류 처리 - 재시도 옵션 제공
        if (
          errorMessage.includes("network") ||
          errorMessage.includes("fetch")
        ) {
          Alert.alert(t("common.error"), t("subscriptionDetail.networkError"), [
            {
              text: t("common.cancel"),
              style: "cancel",
              onPress: () => setIsSaving(false),
            },
            {
              text: t("subscriptionDetail.retry"),
              onPress: () => {
                // 재시도
                proceedWithSave();
              },
            },
          ]);
          return;
        }

        // 기타 저장 실패 시 에러 메시지 표시
        Alert.alert(
          t("common.error"),
          result.error || t("subscriptionDetail.saveError"),
          [
            {
              text: t("common.ok"),
              onPress: () => setIsSaving(false),
            },
          ]
        );
        return;
      }

      // 저장 성공 시
      setOriginalSubscription(result.data!);
      setIsEditMode(false);
      setIsSaving(false);

      // 성공 메시지 표시
      Alert.alert(t("common.success"), t("subscriptionDetail.saveSuccess"));
    } catch (error: any) {
      console.error("저장 실패:", error);

      // 네트워크 오류 감지 - 재시도 옵션 제공
      if (
        error.message?.includes("network") ||
        error.message?.includes("fetch") ||
        !navigator.onLine
      ) {
        Alert.alert(t("common.error"), t("subscriptionDetail.networkError"), [
          {
            text: t("common.cancel"),
            style: "cancel",
            onPress: () => setIsSaving(false),
          },
          {
            text: t("subscriptionDetail.retry"),
            onPress: () => {
              // 재시도
              proceedWithSave();
            },
          },
        ]);
      } else {
        Alert.alert(t("common.error"), t("subscriptionDetail.saveError"), [
          {
            text: t("common.ok"),
            onPress: () => setIsSaving(false),
          },
        ]);
      }
    }
  };

  // 취소 함수
  const handleCancel = () => {
    if (!originalSubscription) return;

    // 변경사항을 버리고 원본 데이터로 복원
    setServiceName(originalSubscription.serviceName);
    setCategory(originalSubscription.category || "");
    setCustomCategory("");
    setPrice(originalSubscription.price.toString());
    setCurrency(originalSubscription.currency);
    setBillingCycle(originalSubscription.billingCycle);
    setPaymentDate(
      originalSubscription.paymentDate !== undefined &&
        originalSubscription.paymentDate !== null
        ? originalSubscription.paymentDate.toString()
        : "1"
    );
    setPaymentMethod(originalSubscription.paymentMethod || "");
    setSelectedColor(originalSubscription.color || "#007AFF");
    setSelectedIcon(originalSubscription.icon || "netflix");
    setCustomColorInput("");

    // 읽기 모드로 전환
    setIsEditMode(false);
  };

  // 로딩 상태
  if (isLoading) {
    return (
      <Container style={{ backgroundColor: theme.bg }}>
        <LoadingContainer>
          <ActivityIndicator size="large" color={theme.text} />
        </LoadingContainer>
      </Container>
    );
  }

  // 에러 상태
  if (loadError || !originalSubscription) {
    return (
      <ErrorView
        backgroundColor={theme.bg}
        textColor={theme.text}
        errorMessage={loadError || t("errors.notFound")}
        onRetry={loadSubscription}
      />
    );
  }

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <ContentContainer
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <FormContainer>
          {/* 기본 정보 섹션 */}
          <SectionCard
            style={{
              backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF",
              ...getShadowStyle(),
            }}
          >
            <SectionTitle style={{ color: theme.text }}>
              {t("addSubscription.basicInfo")}
            </SectionTitle>

            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.serviceName")}
              </Label>
              {isEditMode ? (
                <InputField
                  value={serviceName}
                  onChangeText={setServiceName}
                  placeholder={t("addSubscription.serviceName")}
                  placeholderTextColor={theme.text + "60"}
                  $bgColor={isDark ? "#2C2C2E" : "#F5F5F5"}
                  $textColor={theme.text}
                  $borderColor={getInputBorderColor("serviceName")}
                  maxLength={50}
                  onFocus={() => setFocusedField("serviceName")}
                  onBlur={() => setFocusedField(null)}
                />
              ) : (
                <ValueText style={{ color: theme.text }}>
                  {originalSubscription.serviceName}
                </ValueText>
              )}
            </InfoGroup>

            <InfoGroup style={{ marginBottom: 0 }}>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.category")}
              </Label>
              {isEditMode ? (
                <PickerButton
                  onPress={() => setShowCategoryModal(true)}
                  style={{
                    backgroundColor: isDark ? "#2C2C2E" : "#F5F5F5",
                  }}
                  $borderColor={isDark ? "#2C2C2E" : "#F5F5F5"}
                  activeOpacity={0.7}
                >
                  <PickerButtonContent>
                    <PickerButtonText
                      style={{
                        color: category ? theme.text : theme.text + "60",
                      }}
                    >
                      {getCategoryLabel(category)}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              ) : (
                <ValueText style={{ color: theme.text }}>
                  {getCategoryLabel(originalSubscription.category || "")}
                </ValueText>
              )}
            </InfoGroup>

            {/* 커스텀 카테고리 입력 (카테고리가 "other"일 때) */}
            {isEditMode && category === "other" && (
              <InfoGroup style={{ marginTop: 16, marginBottom: 0 }}>
                <Label style={{ color: theme.text }}>
                  {t("addSubscription.categoryName")}
                </Label>
                <InputField
                  value={customCategory}
                  onChangeText={setCustomCategory}
                  placeholder={t("addSubscription.categoryPlaceholder")}
                  placeholderTextColor={theme.text + "60"}
                  $bgColor={isDark ? "#2C2C2E" : "#F5F5F5"}
                  $textColor={theme.text}
                  $borderColor={getInputBorderColor("customCategory")}
                  maxLength={50}
                  onFocus={() => setFocusedField("customCategory")}
                  onBlur={() => setFocusedField(null)}
                />
              </InfoGroup>
            )}
          </SectionCard>

          {/* 요금 정보 섹션 */}
          <SectionCard
            style={{
              backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF",
              ...getShadowStyle(),
            }}
          >
            <SectionTitle style={{ color: theme.text }}>
              {t("addSubscription.pricingInfo")}
            </SectionTitle>

            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.price")}
              </Label>
              {isEditMode ? (
                <InputField
                  value={price ? formatPrice(parseInt(price)) : ""}
                  onChangeText={handlePriceChange}
                  placeholder={t("addSubscription.price")}
                  placeholderTextColor={theme.text + "60"}
                  $bgColor={isDark ? "#2C2C2E" : "#F5F5F5"}
                  $textColor={theme.text}
                  $borderColor={getInputBorderColor("price")}
                  keyboardType="numeric"
                  onFocus={() => setFocusedField("price")}
                  onBlur={() => setFocusedField(null)}
                />
              ) : (
                <ValueText style={{ color: theme.text }}>
                  {formatPrice(originalSubscription.price)}
                </ValueText>
              )}
            </InfoGroup>

            <InfoGroup style={{ marginBottom: 0 }}>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.currency")}
              </Label>
              {isEditMode ? (
                <PickerButton
                  onPress={() => setShowCurrencyModal(true)}
                  style={{
                    backgroundColor: isDark ? "#2C2C2E" : "#F5F5F5",
                  }}
                  $borderColor={isDark ? "#2C2C2E" : "#F5F5F5"}
                  activeOpacity={0.7}
                >
                  <PickerButtonContent>
                    <PickerButtonText style={{ color: theme.text }}>
                      {getCurrencyLabel(currency)}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              ) : (
                <ValueText style={{ color: theme.text }}>
                  {getCurrencyLabel(originalSubscription.currency)}
                </ValueText>
              )}
            </InfoGroup>
          </SectionCard>

          {/* 디자인 섹션 */}
          <SectionCard
            style={{
              backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF",
              ...getShadowStyle(),
            }}
          >
            <SectionTitle style={{ color: theme.text }}>
              {t("design.title")}
            </SectionTitle>

            {/* 포인트 색상 선택 */}
            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("design.pointColor")}
              </Label>
              {isEditMode ? (
                <PickerButton
                  onPress={() => setShowColorModal(true)}
                  style={{
                    backgroundColor: isDark ? "#2C2C2E" : "#F9F9F9",
                    borderColor:
                      focusedField === "color" ? "#007AFF" : theme.text + "20",
                    borderWidth: 1.5,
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
              ) : (
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: originalSubscription?.color || "#007AFF",
                      marginRight: 12,
                    }}
                  />
                  <ValueText style={{ color: theme.text }}>
                    {originalSubscription?.color || "#007AFF"}
                  </ValueText>
                </View>
              )}
            </InfoGroup>

            {/* 아이콘 선택 */}
            <InfoGroup style={{ marginBottom: 0 }}>
              <Label style={{ color: theme.text }}>{t("design.icon")}</Label>
              {isEditMode ? (
                <PickerButton
                  onPress={() =>
                    navigation.navigate("IconSelection", {
                      selectedIconId: selectedIcon,
                    })
                  }
                  style={{
                    backgroundColor: isDark ? "#2C2C2E" : "#F9F9F9",
                    borderColor: theme.text + "20",
                    borderWidth: 1.5,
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
              ) : (
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  {(() => {
                    const icon = getIconById(
                      originalSubscription?.icon || "netflix"
                    );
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
                  <ValueText style={{ color: theme.text }}>
                    {getIconById(originalSubscription?.icon || "netflix")
                      ?.name || "-"}
                  </ValueText>
                </View>
              )}
            </InfoGroup>
          </SectionCard>

          {/* 결제 정보 섹션 */}
          <SectionCard
            style={{
              backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF",
              ...getShadowStyle(),
            }}
          >
            <SectionTitle style={{ color: theme.text }}>
              {t("addSubscription.paymentInfo")}
            </SectionTitle>

            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.paymentCycle")}
              </Label>
              {isEditMode ? (
                <PickerButton
                  onPress={() => setShowBillingCycleModal(true)}
                  style={{
                    backgroundColor: isDark ? "#2C2C2E" : "#F5F5F5",
                  }}
                  $borderColor={isDark ? "#2C2C2E" : "#F5F5F5"}
                  activeOpacity={0.7}
                >
                  <PickerButtonContent>
                    <PickerButtonText style={{ color: theme.text }}>
                      {getCycleLabel(billingCycle)}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              ) : (
                <ValueText style={{ color: theme.text }}>
                  {getCycleLabel(originalSubscription.billingCycle)}
                </ValueText>
              )}
            </InfoGroup>

            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.monthlyPaymentDate")}
              </Label>
              {isEditMode ? (
                <InputField
                  value={paymentDate}
                  onChangeText={(text) => {
                    // 숫자만 허용
                    const numericValue = text.replace(/[^0-9]/g, "");
                    setPaymentDate(numericValue);
                  }}
                  placeholder="1-31"
                  placeholderTextColor={theme.text + "60"}
                  $bgColor={isDark ? "#2C2C2E" : "#F5F5F5"}
                  $textColor={theme.text}
                  $borderColor={getInputBorderColor("paymentDate")}
                  keyboardType="numeric"
                  maxLength={2}
                  onFocus={() => setFocusedField("paymentDate")}
                  onBlur={() => setFocusedField(null)}
                />
              ) : (
                <ValueText style={{ color: theme.text }}>
                  {originalSubscription.paymentDate
                    ? t("dashboard.monthlyPaymentDay", {
                        day: originalSubscription.paymentDate.toString(),
                      })
                    : "-"}
                </ValueText>
              )}
            </InfoGroup>

            <InfoGroup style={{ marginBottom: 0 }}>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.paymentMethod")}
              </Label>
              {isEditMode ? (
                <PickerButton
                  onPress={() => setShowPaymentMethodModal(true)}
                  style={{
                    backgroundColor: isDark ? "#2C2C2E" : "#F5F5F5",
                  }}
                  $borderColor={isDark ? "#2C2C2E" : "#F5F5F5"}
                  activeOpacity={0.7}
                >
                  <PickerButtonContent>
                    <PickerButtonText
                      style={{
                        color: paymentMethod ? theme.text : theme.text + "60",
                      }}
                    >
                      {getPaymentMethodLabel(paymentMethod)}
                    </PickerButtonText>
                  </PickerButtonContent>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={theme.text + "60"}
                  />
                </PickerButton>
              ) : (
                <ValueText style={{ color: theme.text }}>
                  {getPaymentMethodLabel(
                    originalSubscription.paymentMethod || ""
                  )}
                </ValueText>
              )}
            </InfoGroup>
          </SectionCard>
        </FormContainer>
      </ContentContainer>

      {/* 하단 액션 버튼 */}
      <ActionButtonsContainer
        style={{
          paddingBottom: insets.bottom + 20,
          backgroundColor: theme.bg,
        }}
      >
        {!isEditMode ? (
          // 읽기 모드: 구독 수정 버튼
          <ActionButton
            $bgColor="#007AFF"
            onPress={enterEditMode}
            activeOpacity={0.8}
          >
            <ActionButtonText $color="#FFFFFF">
              {t("subscriptionDetail.editButton")}
            </ActionButtonText>
          </ActionButton>
        ) : (
          // 편집 모드: 취소 및 저장 버튼
          <>
            <ActionButton
              $bgColor={isDark ? "#2C2C2E" : "#F2F2F7"}
              onPress={handleCancel}
              activeOpacity={0.8}
              disabled={isSaving}
            >
              <ActionButtonText $color={isDark ? "#FFFFFF" : "#000000"}>
                {t("subscriptionDetail.cancelButton")}
              </ActionButtonText>
            </ActionButton>
            <ActionButton
              $bgColor="#007AFF"
              onPress={handleSave}
              activeOpacity={0.8}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <ActionButtonText $color="#FFFFFF">
                  {t("subscriptionDetail.saveButton")}
                </ActionButtonText>
              )}
            </ActionButton>
          </>
        )}
      </ActionButtonsContainer>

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
          <ModalContent
            style={{ backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF" }}
          >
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
                    activeOpacity={0.7}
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
          <ModalContent
            style={{ backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF" }}
          >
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
                    activeOpacity={0.7}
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
          <ModalContent
            style={{ backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF" }}
          >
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
                    activeOpacity={0.7}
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
          <ModalContent
            style={{ backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF" }}
          >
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
                    activeOpacity={0.7}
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
          <ModalContent style={{ backgroundColor: theme.bg, maxHeight: 600 }}>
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
