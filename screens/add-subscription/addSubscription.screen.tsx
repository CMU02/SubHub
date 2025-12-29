import React from "react";
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Dimensions,
  TouchableOpacity,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { styled } from "styled-components";
import {
  Grid3X3,
  Edit3,
  DollarSign,
  Globe,
  Calendar,
  CalendarDays,
  CreditCard,
  CheckCircle2,
  ChevronDown,
} from "lucide-react-native";

import { useColors } from "../../context/ThemeProvider";
import { useTranslation } from "../../hooks/useTranslation";
import { getIconById } from "../../components/Icons";
import { clampedSize, _spacing, _borderRadius } from "../../utils/responsive";
import {
  FormField,
  PickerField,
  SectionCard,
  SelectModal,
  ColorSelectionModal,
} from "../../components/form-components";

// 화면 크기 가져오기
const { width: WIDTH, height: HEIGHT } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _formPadding = _spacing * 1.67; // 20px → 반응형
const _colorButtonSize = clampedSize(WIDTH * 0.14, 44, 64); // 56px → 반응형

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

const DisclaimerContainer = styled(View)`
  margin-bottom: 16px;
`;

const DisclaimerText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 13px;
  line-height: 18px;
  opacity: 0.7;
`;

const ColorGrid = styled(View)`
  padding: 20px;
`;

const ColorRow = styled(View)`
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 16px;
`;

interface AddSubscriptionScreenProps {
  // 상태 관리
  serviceName: string;
  setServiceName: (value: string) => void;
  price: string;
  setPrice: (value: string) => void;
  currency: string;
  setCurrency: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  customCategory: string;
  setCustomCategory: (value: string) => void;
  billingCycle: string;
  setBillingCycle: (value: string) => void;
  paymentMethod: string;
  setPaymentMethod: (value: string) => void;
  billingDate: string;
  setBillingDate: (value: string) => void;
  selectedColor: string;
  setSelectedColor: (value: string) => void;
  selectedIcon: string;
  setSelectedIcon: (value: string) => void;
  customColorInput: string;
  setCustomColorInput: (value: string) => void;
  isLoading: boolean;

  // 모달 상태
  showCurrencyModal: boolean;
  setShowCurrencyModal: (value: boolean) => void;
  showCategoryModal: boolean;
  setShowCategoryModal: (value: boolean) => void;
  showBillingCycleModal: boolean;
  setShowBillingCycleModal: (value: boolean) => void;
  showPaymentMethodModal: boolean;
  setShowPaymentMethodModal: (value: boolean) => void;
  showColorModal: boolean;
  setShowColorModal: (value: boolean) => void;

  // 옵션 데이터
  currencies: Array<{ value: string; label: string }>;
  categories: Array<{ value: string; label: string }>;
  billingCycles: Array<{ value: string; label: string }>;
  paymentMethods: Array<{ value: string; label: string }>;

  // 라벨 헬퍼 함수
  getCurrencyLabel: () => string;
  getCategoryLabel: () => string;
  getBillingCycleLabel: () => string;
  getPaymentMethodLabel: () => string;

  // 이벤트 핸들러
  handleSave: () => void;
  onNavigateToIconSelection: () => void;

  // Route params
  hasOcrData: boolean;
}

const AddSubscriptionScreen = ({
  serviceName,
  setServiceName,
  price,
  setPrice,
  currency,
  setCurrency,
  category,
  setCategory,
  customCategory,
  setCustomCategory,
  billingCycle,
  setBillingCycle,
  paymentMethod,
  setPaymentMethod,
  billingDate,
  setBillingDate,
  selectedColor,
  setSelectedColor,
  selectedIcon,
  setSelectedIcon,
  customColorInput,
  setCustomColorInput,
  isLoading,
  showCurrencyModal,
  setShowCurrencyModal,
  showCategoryModal,
  setShowCategoryModal,
  showBillingCycleModal,
  setShowBillingCycleModal,
  showPaymentMethodModal,
  setShowPaymentMethodModal,
  showColorModal,
  setShowColorModal,
  currencies,
  categories,
  billingCycles,
  paymentMethods,
  getCurrencyLabel,
  getCategoryLabel,
  getBillingCycleLabel,
  getPaymentMethodLabel,
  handleSave,
  onNavigateToIconSelection,
  hasOcrData,
}: AddSubscriptionScreenProps) => {
  const theme = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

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
            {/* OCR 인식 안내 문구 */}
            {hasOcrData && (
              <DisclaimerContainer>
                <DisclaimerText style={{ color: theme.text }}>
                  {t("ocr.disclaimer")}
                </DisclaimerText>
              </DisclaimerContainer>
            )}

            {/* 기본 정보 섹션 */}
            <SectionCard title={t("addSubscription.basicInfo")}>
              <FormField
                label={t("addSubscription.serviceName")}
                value={serviceName}
                onChangeText={setServiceName}
                placeholder={t("addSubscription.serviceNamePlaceholder")}
                leftIcon={<Grid3X3 size={20} color={theme.text + "80"} />}
                isEditMode={true}
              />

              <PickerField
                label={t("addSubscription.category")}
                value={category}
                displayValue={getCategoryLabel()}
                isEditMode={true}
                onPress={() => setShowCategoryModal(true)}
                hasValue={!!category}
                leftIcon={<Grid3X3 size={20} color={theme.text + "80"} />}
              />

              {/* 기타 카테고리 입력 */}
              {category === "other" && (
                <FormField
                  label={t("addSubscription.categoryName")}
                  value={customCategory}
                  onChangeText={setCustomCategory}
                  placeholder={t("addSubscription.categoryPlaceholder")}
                  leftIcon={<Edit3 size={20} color="#007AFF" />}
                  isEditMode={true}
                />
              )}
            </SectionCard>

            {/* 디자인 섹션 */}
            <SectionCard title={t("design.title")}>
              <PickerField
                label={t("design.pointColor")}
                value={selectedColor}
                displayValue={t("design.selectedColor")}
                isEditMode={true}
                onPress={() => setShowColorModal(true)}
                hasValue={true}
                leftIcon={
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: selectedColor,
                    }}
                  />
                }
              />

              <PickerField
                label={t("design.icon")}
                value={selectedIcon}
                displayValue={
                  getIconById(selectedIcon)?.name || t("design.selectIconTitle")
                }
                isEditMode={true}
                onPress={onNavigateToIconSelection}
                hasValue={!!selectedIcon}
                leftIcon={(() => {
                  const icon = getIconById(selectedIcon);
                  if (icon) {
                    const IconComponent = icon.Icon;
                    return <IconComponent size={24} color={icon.color} />;
                  }
                  return null;
                })()}
              />
            </SectionCard>

            {/* 요금 정보 섹션 */}
            <SectionCard title={t("addSubscription.pricingInfo")}>
              <FormField
                label={t("addSubscription.price")}
                value={price}
                onChangeText={setPrice}
                placeholder={t("addSubscription.pricePlaceholder")}
                leftIcon={<DollarSign size={20} color={theme.text + "80"} />}
                isEditMode={true}
              />

              <PickerField
                label={t("addSubscription.currency")}
                value={currency}
                displayValue={getCurrencyLabel()}
                isEditMode={true}
                onPress={() => setShowCurrencyModal(true)}
                hasValue={true}
                leftIcon={<Globe size={20} color={theme.text + "80"} />}
              />
            </SectionCard>

            {/* 결제 정보 섹션 */}
            <SectionCard title={t("addSubscription.paymentInfo")}>
              <PickerField
                label={t("addSubscription.paymentCycle")}
                value={billingCycle}
                displayValue={getBillingCycleLabel()}
                isEditMode={true}
                onPress={() => setShowBillingCycleModal(true)}
                hasValue={true}
                leftIcon={<Calendar size={20} color={theme.text + "80"} />}
              />

              <FormField
                label={t("addSubscription.monthlyPaymentDate")}
                value={billingDate}
                onChangeText={setBillingDate}
                placeholder={t("addSubscription.paymentDatePlaceholder")}
                keyboardType="numeric"
                leftIcon={<CalendarDays size={20} color={theme.text + "80"} />}
                isEditMode={true}
              />

              <PickerField
                label={t("addSubscription.paymentMethod")}
                value={paymentMethod}
                displayValue={getPaymentMethodLabel()}
                isEditMode={true}
                onPress={() => setShowPaymentMethodModal(true)}
                hasValue={!!paymentMethod}
                leftIcon={<CreditCard size={20} color={theme.text + "80"} />}
                noMarginBottom
              />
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
                <CheckCircle2 size={24} color="white" />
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

      {/* 모달들 */}
      <SelectModal
        visible={showCurrencyModal}
        title={t("addSubscription.selectCurrency")}
        options={currencies}
        selectedValue={currency}
        onSelect={setCurrency}
        onClose={() => setShowCurrencyModal(false)}
        closeText={t("common.close")}
      />

      <SelectModal
        visible={showCategoryModal}
        title={t("addSubscription.selectCategory")}
        options={categories}
        selectedValue={category}
        onSelect={setCategory}
        onClose={() => setShowCategoryModal(false)}
        closeText={t("common.close")}
      />

      <SelectModal
        visible={showBillingCycleModal}
        title={t("addSubscription.paymentCycle")}
        options={billingCycles}
        selectedValue={billingCycle}
        onSelect={setBillingCycle}
        onClose={() => setShowBillingCycleModal(false)}
        closeText={t("common.close")}
      />

      <SelectModal
        visible={showPaymentMethodModal}
        title={t("addSubscription.selectPaymentMethod")}
        options={paymentMethods}
        selectedValue={paymentMethod}
        onSelect={setPaymentMethod}
        onClose={() => setShowPaymentMethodModal(false)}
        closeText={t("common.close")}
      />

      <ColorSelectionModal
        visible={showColorModal}
        selectedColor={selectedColor}
        customColorInput={customColorInput}
        onColorSelect={setSelectedColor}
        onCustomColorChange={setCustomColorInput}
        onClose={() => setShowColorModal(false)}
      />

      {/* 색상 선택 모달은 별도 컴포넌트로 분리 예정 */}
    </Container>
  );
};

export default AddSubscriptionScreen;
