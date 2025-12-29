import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useState, useEffect } from "react";
import { Alert } from "react-native";

import { MainStackList } from "../../navigations/MainStack";
import { createSubscription } from "../../services/subscriptionService";
import { useTranslation } from "../../hooks/useTranslation";
import AddSubscriptionScreen from "./addSubscription.screen";

export default function AddSubscriptionLogic() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const route = useRoute<RouteProp<MainStackList, "AddSubscription">>();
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

  // 저장 핸들러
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

  // 아이콘 선택 화면으로 이동
  const onNavigateToIconSelection = () => {
    navigation.navigate("IconSelection", {
      selectedIconId: selectedIcon,
    });
  };

  return (
    <AddSubscriptionScreen
      serviceName={serviceName}
      setServiceName={setServiceName}
      price={price}
      setPrice={setPrice}
      currency={currency}
      setCurrency={setCurrency}
      category={category}
      setCategory={setCategory}
      customCategory={customCategory}
      setCustomCategory={setCustomCategory}
      billingCycle={billingCycle}
      setBillingCycle={setBillingCycle}
      paymentMethod={paymentMethod}
      setPaymentMethod={setPaymentMethod}
      billingDate={billingDate}
      setBillingDate={setBillingDate}
      selectedColor={selectedColor}
      setSelectedColor={setSelectedColor}
      selectedIcon={selectedIcon}
      setSelectedIcon={setSelectedIcon}
      customColorInput={customColorInput}
      setCustomColorInput={setCustomColorInput}
      isLoading={isLoading}
      showCurrencyModal={showCurrencyModal}
      setShowCurrencyModal={setShowCurrencyModal}
      showCategoryModal={showCategoryModal}
      setShowCategoryModal={setShowCategoryModal}
      showBillingCycleModal={showBillingCycleModal}
      setShowBillingCycleModal={setShowBillingCycleModal}
      showPaymentMethodModal={showPaymentMethodModal}
      setShowPaymentMethodModal={setShowPaymentMethodModal}
      showColorModal={showColorModal}
      setShowColorModal={setShowColorModal}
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
      hasOcrData={
        !!(route.params?.parsedTexts && route.params.parsedTexts.length > 0)
      }
    />
  );
}
