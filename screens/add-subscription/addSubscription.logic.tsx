import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState, useEffect, useCallback } from "react";
import { Alert } from "react-native";

import { MainStackList } from "../../navigations/MainStack";
import { createSubscription } from "../../services/subscriptionService";
import { useTranslation } from "../../hooks/useTranslation";
import { useAIPhotoCount } from "../../hooks/useAIPhotoCount";
import AddSubscriptionScreen from "./addSubscription.screen";
import {
  AddSubscriptionState,
  AddSubscriptionEditData,
  AddSubscriptionModalState,
  SelectOption,
} from "../../types/screens/add-subscription";

const AddSubscriptionLogic = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const route = useRoute<RouteProp<MainStackList, "AddSubscription">>();
  const { t } = useTranslation();

  // AI 촬영 횟수 관리
  const { decrementCount } = useAIPhotoCount();

  // AI 촬영에서 왔는지 여부
  const isFromAICapture = route.params?.fromAICapture === true;

  // 기본 state 정의
  const [state, setState] = useState<AddSubscriptionState>({
    isLoading: false,
  });

  // 편집 중인 데이터 - route params에서 초기값 설정
  const [editData, setEditData] = useState<AddSubscriptionEditData>({
    serviceName: route.params?.serviceName || "",
    price: route.params?.price ? String(route.params.price) : "",
    currency: route.params?.currency || "KRW",
    category: route.params?.category || "",
    customCategory: "",
    billingCycle: "monthly",
    paymentMethod: "",
    billingDate: "1",
    selectedColor: "#007AFF",
    selectedIcon: "play",
    customColorInput: "",
  });

  // 모달 상태
  const [modalState, setModalState] = useState<AddSubscriptionModalState>({
    showCurrencyModal: false,
    showCategoryModal: false,
    showBillingCycleModal: false,
    showPaymentMethodModal: false,
    showColorModal: false,
  });

  // IconSelection에서 돌아올 때 선택된 아이콘 업데이트
  useEffect(() => {
    if (route.params?.selectedIconId) {
      setEditData((prev) => ({
        ...prev,
        selectedIcon: route.params.selectedIconId!,
      }));
    }
  }, [route.params?.selectedIconId]);

  // 편집 데이터 업데이트 헬퍼 함수
  const updateEditData = useCallback(
    (field: keyof AddSubscriptionEditData, value: string) => {
      setEditData((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  // 모달 상태 업데이트 헬퍼 함수
  const updateModalState = useCallback(
    (field: keyof AddSubscriptionModalState, value: boolean) => {
      setModalState((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  // 선택 옵션들
  const currencies: SelectOption[] = [
    { value: "KRW", label: t("addSubscription.currencies.KRW") },
    { value: "USD", label: t("addSubscription.currencies.USD") },
    { value: "EUR", label: t("addSubscription.currencies.EUR") },
    { value: "JPY", label: t("addSubscription.currencies.JPY") },
  ];

  const categories: SelectOption[] = [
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

  const billingCycles: SelectOption[] = [
    { value: "monthly", label: t("addSubscription.cycles.monthly") },
    { value: "yearly", label: t("addSubscription.cycles.yearly") },
    { value: "weekly", label: t("addSubscription.cycles.weekly") },
  ];

  const paymentMethods: SelectOption[] = [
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
  const getCurrencyLabel = useCallback(
    () =>
      currencies.find((c) => c.value === editData.currency)?.label ||
      t("addSubscription.selectCurrency"),
    [editData.currency, currencies, t]
  );

  const getCategoryLabel = useCallback(() => {
    if (editData.category === "other" && editData.customCategory) {
      return editData.customCategory;
    }
    return (
      categories.find((c) => c.value === editData.category)?.label ||
      t("addSubscription.selectCategory")
    );
  }, [editData.category, editData.customCategory, categories, t]);

  const getBillingCycleLabel = useCallback(
    () =>
      billingCycles.find((c) => c.value === editData.billingCycle)?.label ||
      t("addSubscription.paymentCycle"),
    [editData.billingCycle, billingCycles, t]
  );

  const getPaymentMethodLabel = useCallback(
    () =>
      paymentMethods.find((p) => p.value === editData.paymentMethod)?.label ||
      t("addSubscription.selectPaymentMethod"),
    [editData.paymentMethod, paymentMethods, t]
  );

  // 유효성 검증 함수
  const validateForm = useCallback((): boolean => {
    // 서비스 이름 검증
    if (!editData.serviceName || editData.serviceName.trim() === "") {
      Alert.alert(t("common.error"), t("errors.generic"));
      return false;
    }

    // 요금 검증 - 쉼표 제거 후 숫자로 변환
    const cleanedPrice = editData.price.replace(/[,]/g, "");
    const priceNumber = parseFloat(cleanedPrice);
    if (!editData.price || isNaN(priceNumber) || priceNumber <= 0) {
      Alert.alert(t("common.error"), t("errors.generic"));
      return false;
    }

    // 결제일 검증
    const billingDateNum = parseInt(editData.billingDate);
    if (
      !editData.billingDate ||
      isNaN(billingDateNum) ||
      billingDateNum < 1 ||
      billingDateNum > 31
    ) {
      Alert.alert(t("common.error"), t("errors.generic"));
      return false;
    }

    return true;
  }, [editData, t]);

  // 저장 핸들러
  const handleSave = useCallback(async () => {
    if (!validateForm()) {
      return;
    }

    setState((prev) => ({ ...prev, isLoading: true }));

    try {
      // 쉼표 제거 후 숫자로 변환
      const cleanedPrice = editData.price.replace(/[,]/g, "");

      // 카테고리 값 결정 (기타인 경우 커스텀 카테고리 사용)
      const finalCategory =
        editData.category === "other" && editData.customCategory
          ? editData.customCategory
          : editData.category || undefined;

      // SubscriptionService.createSubscription() 호출
      const response = await createSubscription({
        serviceName: editData.serviceName.trim(),
        price: parseFloat(cleanedPrice),
        currency: editData.currency,
        category: finalCategory,
        billingCycle: editData.billingCycle,
        paymentMethod: editData.paymentMethod || undefined,
        paymentDate: parseInt(editData.billingDate),
        color: editData.selectedColor,
        icon: editData.selectedIcon,
      });

      if (!response.success) {
        // 오류 상태 처리 - AI 촬영 횟수 감소하지 않음
        Alert.alert(t("common.error"), response.error || t("errors.generic"));
        setState((prev) => ({ ...prev, isLoading: false }));
        return;
      }

      // AI 촬영에서 왔고 구독 추가 성공 시 촬영 횟수 감소
      if (isFromAICapture) {
        await decrementCount();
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
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, [editData, validateForm, t, navigation, isFromAICapture, decrementCount]);

  // 아이콘 선택 화면으로 이동
  const onNavigateToIconSelection = useCallback(() => {
    navigation.navigate("IconSelection", {
      selectedIconId: editData.selectedIcon,
    });
  }, [navigation, editData.selectedIcon]);

  return (
    <AddSubscriptionScreen
      state={state}
      editData={editData}
      modalState={modalState}
      hasOcrData={
        !!(route.params?.parsedTexts && route.params.parsedTexts.length > 0)
      }
      setEditData={setEditData}
      setModalState={setModalState}
      currencies={currencies}
      categories={categories}
      billingCycles={billingCycles}
      paymentMethods={paymentMethods}
      getCurrencyLabel={getCurrencyLabel}
      getCategoryLabel={getCategoryLabel}
      getBillingCycleLabel={getBillingCycleLabel}
      getPaymentMethodLabel={getPaymentMethodLabel}
      handleSave={handleSave}
      onNavigateToIconSelection={onNavigateToIconSelection}
      updateEditData={updateEditData}
      updateModalState={updateModalState}
    />
  );
};

export default AddSubscriptionLogic;
