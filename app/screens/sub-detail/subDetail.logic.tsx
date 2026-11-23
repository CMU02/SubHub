import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

import SubDetailScreen from "./subDetail.screen";
import { Subscription } from "../../types/Subscription";
import { useTheme } from "../../context/ThemeProvider";
import { MainStackList } from "../../navigations/MainStack";
import {
  getSubscriptionById,
  updateSubscription,
} from "../../services/subscriptionService";
import { useTranslation } from "../../hooks/useTranslation";
import { getErrorInfo, ERROR_TYPES } from "./error/errorHandle";
import {
  DefaultState,
  EditingData,
  ModalState,
  InputBorderColor,
  ShadowStyle,
} from "../../types/screens/sub-detail";

const SubDetailLogic = () => {
  const { isDark, theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const route = useRoute<RouteProp<MainStackList, "SubscriptionDetail">>();
  const { t } = useTranslation();

  // Route params에서 subscriptionId 추출
  const { subscriptionId } = route.params;

  // 기본 state 정의
  const [state, setState] = useState<DefaultState>({
    originalSubscription: null,
    isEditMode: false,
    isLoading: true,
    isSaving: false,
  });

  // 편집 중인 데이터
  const [editData, setEditData] = useState<EditingData>({
    serviceName: "",
    category: "",
    customCategory: "",
    price: "",
    currency: "KRW",
    billingCycle: "monthly",
    paymentDate: "1",
    paymentMethod: "",
    selectedColor: "#007AFF",
    selectedIcon: "play",
    customColorInput: "",
  });

  // 모달 상태
  const [modalState, setModalState] = useState<ModalState>({
    showCategoryModal: false,
    showCurrencyModal: false,
    showBillingCycleModal: false,
    showPaymentMethodModal: false,
    showColorModal: false,
  });

  // 에러 상태
  const [loadError, setLoadError] = useState<string | null>(null);

  // 포커스 상태 관리
  const [focusedField, setFocusedField] = useState<string>("");

  // IconSelection에서 돌아올 때 선택된 아이콘 업데이트
  useEffect(() => {
    if (route.params?.selectedIconId) {
      setEditData((prev) => ({
        ...prev,
        selectedIcon: route.params.selectedIconId!,
      }));
    }
  }, [route.params?.selectedIconId]);

  // 구독 데이터를 편집 상태에 매핑하는 헬퍼 함수
  const mapSubscriptionToEditData = (
    subscription: Subscription
  ): EditingData => ({
    serviceName: subscription.serviceName,
    category: subscription.category ?? "",
    customCategory: "",
    price: subscription.price.toString(),
    currency: subscription.currency,
    billingCycle: subscription.billingCycle,
    paymentDate: subscription.paymentDate?.toString() ?? "1",
    paymentMethod: subscription.paymentMethod ?? "",
    selectedColor: subscription.color ?? "#007AFF",
    selectedIcon: subscription.icon ?? "play",
    customColorInput: "",
  });

  // 에러 처리 핸들러
  const handleLoadError = useCallback(
    (errorMessage: string) => {
      const errorInfo = getErrorInfo(errorMessage);

      // 에러 메시지 설정
      setLoadError(t(errorInfo.messageKey));

      // 액션에 따른 처리
      if (errorInfo.action === "goBack") {
        Alert.alert(
          t("common.error"),
          t("subscriptionDetail.unauthorizedAccess"),
          [{ text: t("common.ok"), onPress: () => navigation.goBack() }]
        );
      }
    },
    [t, navigation]
  );

  // 구독 정보 로드
  const loadSubscription = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true }));
    setLoadError(null);

    try {
      const result = await getSubscriptionById(subscriptionId);

      // 실패 또는 데이터 없음 처리
      if (!result.success || !result.data) {
        const errorMessage = result.error ?? "";
        handleLoadError(errorMessage);
        return;
      }

      // 성공: 원본 데이터 저장 및 편집 데이터 초기화
      setState((prev) => ({
        ...prev,
        originalSubscription: result.data!,
      }));
      setEditData(mapSubscriptionToEditData(result.data));
    } catch (error) {
      // 예외 처리: 네트워크 오류 등
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      const errorInfo = getErrorInfo(errorMessage);

      // 네트워크 오류 감지 (navigator.onLine 체크 포함)
      const isNetworkError =
        errorInfo.type === ERROR_TYPES.NETWORK ||
        (typeof navigator !== "undefined" && !navigator.onLine);

      setLoadError(
        t(isNetworkError ? "errors.network" : "subscriptionDetail.loadingError")
      );
    } finally {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, [subscriptionId, handleLoadError, t]);

  // 그림자 스타일 헬퍼 함수
  const getShadowStyle = useCallback((): ShadowStyle => {
    const baseStyle = {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 8,
    };

    return isDark
      ? { ...baseStyle, shadowOpacity: 0.3, elevation: 5 }
      : { ...baseStyle, shadowOpacity: 0.1, elevation: 3 };
  }, [isDark]);

  // 입력 필드 border 색상 헬퍼 함수
  const getInputBorderColor = useCallback(
    (fieldName: string): InputBorderColor => {
      if (focusedField === fieldName) return "#007AFF";
      return isDark ? "#2C2C2E" : "#F5F5F5";
    },
    [focusedField, isDark]
  );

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
    setEditData((prev) => ({ ...prev, price: numericValue }));
  };

  // 편집 모드 진입
  const enterEditMode = () => {
    const { originalSubscription } = state;
    if (!originalSubscription) return;

    // 원본 데이터를 편집 데이터에 복사
    setEditData(mapSubscriptionToEditData(originalSubscription));

    // 편집 모드로 전환
    setState((prev) => ({ ...prev, isEditMode: true }));
  };

  // 유효성 검증 함수
  const validateForm = (): boolean => {
    const { serviceName, price, paymentDate } = editData;
    const trimmedName = serviceName.trim();

    // 서비스 이름 검증 (1-50자)
    if (!trimmedName) {
      Alert.alert(
        t("common.error"),
        t("subscriptionDetail.validation.serviceNameRequired")
      );
      return false;
    }

    if (trimmedName.length > 50) {
      Alert.alert(
        t("common.error"),
        t("subscriptionDetail.validation.serviceNameTooLong")
      );
      return false;
    }

    // 가격 검증 (0보다 큰 숫자)
    const priceNumber = parseFloat(price.replace(/,/g, ""));
    if (isNaN(priceNumber) || priceNumber <= 0) {
      Alert.alert(
        t("common.error"),
        t("subscriptionDetail.validation.invalidPrice")
      );
      return false;
    }

    // 결제일 검증 (1-31 범위)
    if (paymentDate) {
      const dateNumber = parseInt(paymentDate, 10);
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

  // 편집 데이터를 업데이트 입력 형식으로 변환
  const buildUpdatePayload = () => {
    const {
      serviceName,
      category,
      customCategory,
      price,
      currency,
      billingCycle,
      paymentDate,
      paymentMethod,
      selectedColor,
      selectedIcon,
    } = editData;

    // 카테고리 값 결정 (기타인 경우 커스텀 카테고리 사용)
    const finalCategory =
      category === "other" && customCategory
        ? customCategory
        : category || undefined;

    return {
      serviceName: serviceName.trim(),
      category: finalCategory,
      price: parseFloat(price.replace(/,/g, "")),
      currency,
      billingCycle,
      paymentDate: paymentDate ? parseInt(paymentDate, 10) : undefined,
      paymentMethod: paymentMethod || undefined,
      color: selectedColor,
      icon: selectedIcon,
    };
  };

  // 저장 에러 처리
  const handleSaveError = (errorMessage: string) => {
    const errorInfo = getErrorInfo(errorMessage);

    // 권한 오류 처리
    if (
      errorInfo.type === ERROR_TYPES.UNAUTHORIZED ||
      errorInfo.type === ERROR_TYPES.PERMISSION
    ) {
      Alert.alert(
        t("common.error"),
        t("subscriptionDetail.unauthorizedUpdate"),
        [
          {
            text: t("common.ok"),
            onPress: () => {
              setState((prev) => ({ ...prev, isSaving: false }));
              navigation.goBack();
            },
          },
        ]
      );
      return;
    }

    // 네트워크 오류 처리 - 재시도 옵션 제공
    if (errorInfo.type === ERROR_TYPES.NETWORK) {
      Alert.alert(t("common.error"), t("subscriptionDetail.networkError"), [
        {
          text: t("common.cancel"),
          style: "cancel",
          onPress: () => setState((prev) => ({ ...prev, isSaving: false })),
        },
        {
          text: t("subscriptionDetail.retry"),
          onPress: proceedWithSave,
        },
      ]);
      return;
    }

    // 기타 오류
    Alert.alert(
      t("common.error"),
      errorMessage || t("subscriptionDetail.saveError"),
      [
        {
          text: t("common.ok"),
          onPress: () => setState((prev) => ({ ...prev, isSaving: false })),
        },
      ]
    );
  };

  // 실제 저장 로직
  const proceedWithSave = async () => {
    try {
      const payload = buildUpdatePayload();
      const result = await updateSubscription(subscriptionId, payload);

      if (!result.success) {
        handleSaveError(result.error ?? "");
        return;
      }

      // 저장 성공
      setState((prev) => ({
        ...prev,
        originalSubscription: result.data!,
        isEditMode: false,
        isSaving: false,
      }));

      Alert.alert(t("common.success"), t("subscriptionDetail.saveSuccess"));
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      handleSaveError(errorMessage);
    }
  };

  // 저장 함수
  const handleSave = async () => {
    if (!validateForm()) return;

    setState((prev) => ({ ...prev, isSaving: true }));

    try {
      await proceedWithSave();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      handleSaveError(errorMessage);
    }
  };

  // 취소 함수
  const handleCancel = () => {
    const { originalSubscription } = state;
    if (!originalSubscription) return;

    // 원본 데이터로 복원
    setEditData(mapSubscriptionToEditData(originalSubscription));

    // 읽기 모드로 전환
    setState((prev) => ({ ...prev, isEditMode: false }));
  };

  // 아이콘 선택 화면으로 이동
  const onNavigateToIconSelection = useCallback(() => {
    navigation.navigate("IconSelection", {
      selectedIconId: editData.selectedIcon,
    });
  }, [navigation, editData.selectedIcon]);

  // 초기 로드
  useEffect(() => {
    loadSubscription();
  }, [loadSubscription]);

  // 헤더 타이틀 업데이트
  useEffect(() => {
    const { isEditMode } = state;

    navigation.setOptions({
      headerTitle: isEditMode
        ? t("subscriptionDetail.editTitle")
        : t("subscriptionDetail.title"),
    });
  }, [state.isEditMode, navigation, t]);

  return (
    <SubDetailScreen
      state={state}
      editData={editData}
      modalState={modalState}
      loadError={loadError}
      focusedField={focusedField}
      setEditData={setEditData}
      setModalState={setModalState}
      setFocusedField={setFocusedField}
      getShadowStyle={getShadowStyle}
      getInputBorderColor={getInputBorderColor}
      loadSubscription={loadSubscription}
      getCategoryLabel={getCategoryLabel}
      getCurrencyLabel={getCurrencyLabel}
      getCycleLabel={getCycleLabel}
      getPaymentMethodLable={getPaymentMethodLabel}
      formatPrice={formatPrice}
      handlePriceChange={handlePriceChange}
      enterEditMode={enterEditMode}
      validateForm={validateForm}
      handleSave={handleSave}
      proceedWithSave={proceedWithSave}
      handleCancel={handleCancel}
      onNavigateToIconSelection={onNavigateToIconSelection}
    />
  );
};

export default SubDetailLogic;
