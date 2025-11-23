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
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useTheme } from "../context/ThemeProvider";
import { MainStackList } from "../navigations/MainStack";
import { Subscription } from "../types/Subscription";
import { useTranslation } from "../hooks/useTranslation";
import {
  getSubscriptionById,
  updateSubscription,
} from "../services/subscriptionService";
import { uploadImage } from "../services/storageService";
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

const ImagePreviewContainer = styled(TouchableOpacity)<{ $bgColor: string }>`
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

const ImageButtonsContainer = styled(View)`
  flex-direction: row;
  gap: 12px;
  margin-top: 12px;
`;

const ImageButton = styled(TouchableOpacity)<{ $bgColor: string }>`
  flex: 1;
  background-color: ${(props) => props.$bgColor};
  padding: 12px;
  border-radius: 8px;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 8px;
`;

const ImageButtonText = styled(Text)<{ $color: string }>`
  font-family: Paperlogy-Medium;
  font-size: 14px;
  color: ${(props) => props.$color};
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
  padding: 12px 16px;
  border-radius: 8px;
  border-width: 2px;
  border-color: ${(props) => props.$borderColor || props.$bgColor};
`;

const PickerButton = styled(TouchableOpacity)<{ $borderColor?: string }>`
  flex-direction: row;
  align-items: center;
  border-radius: 8px;
  padding: 12px 16px;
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
  border-top-left-radius: 24px;
  border-top-right-radius: 24px;
  padding-bottom: 34px;
  max-height: 500px;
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
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageFile, setImageFile] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  // 모달 상태
  const [showCategoryModal, setShowCategoryModal] = useState<boolean>(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState<boolean>(false);
  const [showBillingCycleModal, setShowBillingCycleModal] =
    useState<boolean>(false);
  const [showPaymentMethodModal, setShowPaymentMethodModal] =
    useState<boolean>(false);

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
      setSelectedImage(result.data.imageUrl || null);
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
    setSelectedImage(originalSubscription.imageUrl || null);
    setImageFile(null);

    // 편집 모드로 전환
    setIsEditMode(true);
  };

  // 이미지 선택 함수
  const pickImage = async () => {
    try {
      // 권한 요청
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert(
          t("common.error"),
          t("subscriptionDetail.galleryPermissionError")
        );
        return;
      }

      // 이미지 선택
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "images",
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSelectedImage(asset.uri);
        setImageFile(asset);
      }
    } catch (error) {
      console.error("이미지 선택 오류:", error);
      Alert.alert(t("common.error"), t("subscriptionDetail.imagePickError"));
    }
  };

  // 이미지 제거 함수
  const removeImage = () => {
    Alert.alert(
      t("subscriptionDetail.removeImageConfirm"),
      t("subscriptionDetail.removeImageMessage"),
      [
        {
          text: t("common.cancel"),
          style: "cancel",
        },
        {
          text: t("subscriptionDetail.removeImage"),
          style: "destructive",
          onPress: () => {
            setSelectedImage(null);
            setImageFile(null);
          },
        },
      ]
    );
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
      let imageUrl = selectedImage;

      // 새 이미지가 선택된 경우 Supabase Storage에 업로드
      if (imageFile && imageFile.uri !== originalSubscription?.imageUrl) {
        const uploadResult = await uploadImage({
          uri: imageFile.uri,
          name: imageFile.fileName || `subscription_${Date.now()}.jpg`,
          type: imageFile.mimeType || "image/jpeg",
        });

        // 이미지 업로드 실패 시 에러 처리
        if (!uploadResult.success) {
          const uploadError = uploadResult.error || "";

          // 네트워크 오류인 경우 재시도 옵션 제공
          if (
            uploadError.includes("network") ||
            uploadError.includes("fetch")
          ) {
            Alert.alert(
              t("common.error"),
              t("subscriptionDetail.imageUploadNetworkError"),
              [
                {
                  text: t("common.cancel"),
                  style: "cancel",
                  onPress: () => setIsSaving(false),
                },
                {
                  text: t("subscriptionDetail.retry"),
                  onPress: () => {
                    // 재시도
                    setIsSaving(false);
                    handleSave();
                  },
                },
                {
                  text: t("subscriptionDetail.saveWithoutImage"),
                  onPress: () => {
                    // 이미지 없이 저장 진행
                    imageUrl = originalSubscription?.imageUrl || null;
                    proceedWithSave(imageUrl);
                  },
                },
              ]
            );
            return;
          }

          // 기타 업로드 오류 - 이미지 없이 저장 옵션 제공
          Alert.alert(
            t("common.error"),
            t("subscriptionDetail.imageUploadError"),
            [
              {
                text: t("common.cancel"),
                style: "cancel",
                onPress: () => setIsSaving(false),
              },
              {
                text: t("subscriptionDetail.saveWithoutImage"),
                onPress: () => {
                  // 이미지 없이 저장 진행 (기존 이미지 유지)
                  imageUrl = originalSubscription?.imageUrl || null;
                  proceedWithSave(imageUrl);
                },
              },
            ]
          );
          return;
        }

        imageUrl = uploadResult.publicUrl || null;
      }

      // 저장 진행
      await proceedWithSave(imageUrl);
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
  const proceedWithSave = async (imageUrl: string | null | undefined) => {
    try {
      // updateSubscription 서비스 함수 호출
      const result = await updateSubscription(subscriptionId, {
        serviceName: serviceName.trim(),
        category: category || undefined,
        price: parseFloat(price.replace(/[,]/g, "")),
        currency,
        billingCycle,
        paymentDate: paymentDate ? parseInt(paymentDate) : undefined,
        paymentMethod: paymentMethod || undefined,
        imageUrl: imageUrl || undefined,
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
                proceedWithSave(imageUrl);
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
              proceedWithSave(imageUrl);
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
    setSelectedImage(originalSubscription.imageUrl || null);
    setImageFile(null);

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
          {/* 이미지 섹션 */}
          <ImageSection>
            <ImagePreviewContainer
              $bgColor={isDark ? "#2C2C2E" : "#F5F5F5"}
              onPress={isEditMode ? pickImage : undefined}
              disabled={!isEditMode}
              activeOpacity={isEditMode ? 0.7 : 1}
            >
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

            {/* 편집 모드에서만 이미지 버튼 표시 */}
            {isEditMode && (
              <ImageButtonsContainer>
                <ImageButton
                  $bgColor={isDark ? "#2C2C2E" : "#F5F5F5"}
                  onPress={pickImage}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="images-outline"
                    size={20}
                    color={theme.text}
                  />
                  <ImageButtonText $color={theme.text}>
                    {t("subscriptionDetail.gallery")}
                  </ImageButtonText>
                </ImageButton>

                {selectedImage && (
                  <ImageButton
                    $bgColor={isDark ? "#2C2C2E" : "#F5F5F5"}
                    onPress={removeImage}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                    <ImageButtonText $color="#FF3B30">
                      {t("subscriptionDetail.removeImage")}
                    </ImageButtonText>
                  </ImageButton>
                )}
              </ImageButtonsContainer>
            )}
          </ImageSection>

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
    </Container>
  );
}
