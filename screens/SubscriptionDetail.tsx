import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState, useEffect } from "react";
import { View, Text, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import { Subscription } from "../types/Subscription";
import { useTranslation } from "../hooks/useTranslation";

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

const LoadingContainer = styled(View)`
  flex: 1;
  justify-content: center;
  align-items: center;
`;

export default function SubscriptionDetail() {
  const theme = useColors();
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

  // 구독 정보 로드 (추후 구현)
  useEffect(() => {
    loadSubscription();
  }, [subscriptionId]);

  const loadSubscription = async () => {
    setIsLoading(true);
    try {
      // TODO: Task 4에서 구현
      console.log("구독 정보 로드:", subscriptionId);
    } catch (error) {
      console.error("구독 정보 로드 오류:", error);
    } finally {
      setIsLoading(false);
    }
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

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <ContentContainer
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <FormContainer>
          {/* 이미지 섹션 */}
          <SectionCard style={{ backgroundColor: theme.bg }}>
            <ImageSection>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.subscriptionImage")}
              </Label>
              <ImagePreviewContainer
                $bgColor={theme.bg === "#FFFFFF" ? "#F5F5F5" : "#2C2C2E"}
              >
                <Ionicons
                  name="image-outline"
                  size={64}
                  color={theme.text + "40"}
                />
              </ImagePreviewContainer>
            </ImageSection>
          </SectionCard>

          {/* 기본 정보 섹션 */}
          <SectionCard style={{ backgroundColor: theme.bg }}>
            <SectionTitle style={{ color: theme.text }}>
              {t("addSubscription.basicInfo")}
            </SectionTitle>

            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.serviceName")}
              </Label>
              <ValueText style={{ color: theme.text }}>-</ValueText>
            </InfoGroup>

            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.category")}
              </Label>
              <ValueText style={{ color: theme.text }}>-</ValueText>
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
              <ValueText style={{ color: theme.text }}>-</ValueText>
            </InfoGroup>

            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.currency")}
              </Label>
              <ValueText style={{ color: theme.text }}>-</ValueText>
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
              <ValueText style={{ color: theme.text }}>-</ValueText>
            </InfoGroup>

            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.monthlyPaymentDate")}
              </Label>
              <ValueText style={{ color: theme.text }}>-</ValueText>
            </InfoGroup>

            <InfoGroup>
              <Label style={{ color: theme.text }}>
                {t("addSubscription.paymentMethod")}
              </Label>
              <ValueText style={{ color: theme.text }}>-</ValueText>
            </InfoGroup>
          </SectionCard>
        </FormContainer>
      </ContentContainer>
    </Container>
  );
}
