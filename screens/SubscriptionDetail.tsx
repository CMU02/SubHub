import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  TouchableOpacity,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors, useTheme } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import { Subscription } from "../types/Subscription";
import { useTranslation } from "../hooks/useTranslation";
import { getSubscriptionById } from "../services/subscriptionService";
import ErrorView from "../components/home/ErrorView";

// Styled Components
const Container = styled(View)`
  flex: 1;
`;

const ContentContainer = styled(ScrollView)`
  flex: 1;
`;

const FormContainer = styled(View)`
  padding: 20px;
`;

const SectionCard = styled(View)`
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  shadow-color: #000;
  shadow-offset: 0px 2px;
  shadow-opacity: 0.1;
  shadow-radius: 8px;
  elevation: 3;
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

const ImageSection = styled(View)`
  margin-bottom: 16px;
`;

const ImagePreviewContainer = styled(View)<{ $bgColor: string }>`
  width: 100%;
  height: 200px;
  border-radius: 12px;
  overflow: hidden;
  background-color: ${(props) => props.$bgColor};
  justify-content: center;
  align-items: center;
`;

const SubscriptionImage = styled(Image)`
  width: 100%;
  height: 100%;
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

const ActionButton = styled(TouchableOpacity)<{ $bgColor: string }>`
  background-color: ${(props) => props.$bgColor};
  padding: 16px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
`;

const ActionButtonText = styled(Text)<{ $color: string }>`
  font-family: Paperlogy-SemiBold;
  font-size: 16px;
  color: ${(props) => props.$color};
`;

const InputField = styled(TextInput)<{ $bgColor: string; $textColor: string }>`
  background-color: ${(props) => props.$bgColor};
  color: ${(props) => props.$textColor};
  font-family: Paperlogy-Regular;
  font-size: 16px;
  padding: 12px 16px;
  border-radius: 8px;
  border-width: 1px;
  border-color: ${(props) => props.$bgColor};
`;

export default function SubscriptionDetail() {
  // const theme = useColors();
  const { isDark, theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const route = useRoute<RouteProp<MainStackList, "SubscriptionDetail">>();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  // Route params에서 subscriptionId 추출
  const { subscriptionId } = route.params;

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
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // 모달 상태
  const [showCategoryModal, setShowCategoryModal] = useState<boolean>(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState<boolean>(false);
  const [showBillingCycleModal, setShowBillingCycleModal] =
    useState<boolean>(false);
  const [showPaymentMethodModal, setShowPaymentMethodModal] =
    useState<boolean>(false);

  // 에러 상태
  const [loadError, setLoadError] = useState<string | null>(null);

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

  const loadSubscription = async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const result = await getSubscriptionById(subscriptionId);

      if (!result.success || !result.data) {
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
        result.data.paymentDate !== undefined
          ? result.data.paymentDate.toString()
          : "1"
      );
      setPaymentMethod(result.data.paymentMethod || "");
      setSelectedImage(result.data.imageUrl || null);
    } catch (error) {
      console.error("구독 정보 로드 오류:", error);
      setLoadError(t("subscriptionDetail.loadingError"));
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
      originalSubscription.paymentDate !== undefined
        ? originalSubscription.paymentDate.toString()
        : "1"
    );
    setPaymentMethod(originalSubscription.paymentMethod || "");
    setSelectedImage(originalSubscription.imageUrl || null);

    // 편집 모드로 전환
    setIsEditMode(true);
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
          {/* 이미지 섹션 */}
          <ImageSection>
            <ImagePreviewContainer $bgColor={isDark ? "#2C2C2E" : "#F5F5F5"}>
              {selectedImage ? (
                <SubscriptionImage
                  source={{ uri: selectedImage }}
                  resizeMode="cover"
                />
              ) : (
                <Ionicons
                  name="image-outline"
                  size={64}
                  color={theme.text + "40"}
                />
              )}
            </ImagePreviewContainer>
          </ImageSection>

          {/* 기본 정보 섹션 */}
          <SectionCard style={{ backgroundColor: theme.bg }}>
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
                  maxLength={50}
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
                <ValueText style={{ color: theme.text }}>
                  {getCategoryLabel(category)}
                </ValueText>
              ) : (
                <ValueText style={{ color: theme.text }}>
                  {getCategoryLabel(originalSubscription.category || "")}
                </ValueText>
              )}
            </InfoGroup>
          </SectionCard>

          {/* 요금 정보 섹션 */}
          <SectionCard style={{ backgroundColor: theme.bg }}>
            <SectionTitle style={{ color: theme.text }}>
              {t("addSubscription.pricingInfo")}
            </SectionTitle>

            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.price")}
              </Label>
              {isEditMode ? (
                <InputField
                  value={price}
                  onChangeText={(text) => {
                    // 숫자와 쉼표만 허용
                    const numericValue = text.replace(/[^0-9]/g, "");
                    setPrice(numericValue);
                  }}
                  placeholder={t("addSubscription.price")}
                  placeholderTextColor={theme.text + "60"}
                  $bgColor={isDark ? "#2C2C2E" : "#F5F5F5"}
                  $textColor={theme.text}
                  keyboardType="numeric"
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
                <ValueText style={{ color: theme.text }}>
                  {getCurrencyLabel(currency)}
                </ValueText>
              ) : (
                <ValueText style={{ color: theme.text }}>
                  {getCurrencyLabel(originalSubscription.currency)}
                </ValueText>
              )}
            </InfoGroup>
          </SectionCard>

          {/* 결제 정보 섹션 */}
          <SectionCard style={{ backgroundColor: theme.bg }}>
            <SectionTitle style={{ color: theme.text }}>
              {t("addSubscription.paymentInfo")}
            </SectionTitle>

            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.paymentCycle")}
              </Label>
              {isEditMode ? (
                <ValueText style={{ color: theme.text }}>
                  {getCycleLabel(billingCycle)}
                </ValueText>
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
                  keyboardType="numeric"
                  maxLength={2}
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
                <ValueText style={{ color: theme.text }}>
                  {getPaymentMethodLabel(paymentMethod)}
                </ValueText>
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
          // 편집 모드: 취소 및 저장 버튼 (다음 태스크에서 구현)
          <></>
        )}
      </ActionButtonsContainer>
    </Container>
  );
}
