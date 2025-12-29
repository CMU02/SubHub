import React from "react";
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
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
  AppWindowMac,
  LayoutGrid,
  Banknote,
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
import { AddSubscriptionScreenProps } from "../../types/screens/add-subscription";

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

const AddSubscriptionScreen = ({
  state,
  editData,
  modalState,
  hasOcrData,
  setEditData,
  setModalState,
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
  updateEditData,
  updateModalState,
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
                value={editData.serviceName}
                onChangeText={(value) => updateEditData("serviceName", value)}
                placeholder={t("addSubscription.serviceNamePlaceholder")}
                leftIcon={<AppWindowMac size={20} color={theme.text + "80"} />}
                isEditMode={true}
              />

              <PickerField
                label={t("addSubscription.category")}
                value={editData.category}
                displayValue={getCategoryLabel()}
                isEditMode={true}
                onPress={() => updateModalState("showCategoryModal", true)}
                hasValue={!!editData.category}
                leftIcon={<LayoutGrid size={20} color={theme.text + "80"} />}
              />

              {/* 기타 카테고리 입력 */}
              {editData.category === "other" && (
                <FormField
                  label={t("addSubscription.categoryName")}
                  value={editData.customCategory}
                  onChangeText={(value) =>
                    updateEditData("customCategory", value)
                  }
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
                value={editData.selectedColor}
                displayValue={t("design.selectedColor")}
                isEditMode={true}
                onPress={() => updateModalState("showColorModal", true)}
                hasValue={true}
                leftIcon={
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: editData.selectedColor,
                    }}
                  />
                }
              />

              <PickerField
                label={t("design.icon")}
                value={editData.selectedIcon}
                displayValue={
                  getIconById(editData.selectedIcon)?.name ||
                  t("design.selectIconTitle")
                }
                isEditMode={true}
                onPress={onNavigateToIconSelection}
                hasValue={!!editData.selectedIcon}
                leftIcon={(() => {
                  const icon = getIconById(editData.selectedIcon);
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
                value={editData.price}
                onChangeText={(value) => updateEditData("price", value)}
                placeholder={t("addSubscription.pricePlaceholder")}
                leftIcon={<Banknote size={20} color={theme.text + "80"} />}
                isEditMode={true}
              />

              <PickerField
                label={t("addSubscription.currency")}
                value={editData.currency}
                displayValue={getCurrencyLabel()}
                isEditMode={true}
                onPress={() => updateModalState("showCurrencyModal", true)}
                hasValue={true}
                leftIcon={<Globe size={20} color={theme.text + "80"} />}
              />
            </SectionCard>

            {/* 결제 정보 섹션 */}
            <SectionCard title={t("addSubscription.paymentInfo")}>
              <PickerField
                label={t("addSubscription.paymentCycle")}
                value={editData.billingCycle}
                displayValue={getBillingCycleLabel()}
                isEditMode={true}
                onPress={() => updateModalState("showBillingCycleModal", true)}
                hasValue={true}
                leftIcon={<Calendar size={20} color={theme.text + "80"} />}
              />

              <FormField
                label={t("addSubscription.monthlyPaymentDate")}
                value={editData.billingDate}
                onChangeText={(value) => updateEditData("billingDate", value)}
                placeholder={t("addSubscription.paymentDatePlaceholder")}
                keyboardType="numeric"
                leftIcon={<CalendarDays size={20} color={theme.text + "80"} />}
                isEditMode={true}
              />

              <PickerField
                label={t("addSubscription.paymentMethod")}
                value={editData.paymentMethod}
                displayValue={getPaymentMethodLabel()}
                isEditMode={true}
                onPress={() => updateModalState("showPaymentMethodModal", true)}
                hasValue={!!editData.paymentMethod}
                leftIcon={<CreditCard size={20} color={theme.text + "80"} />}
                noMarginBottom
              />
            </SectionCard>
          </FormContainer>
        </ContentContainer>

        {/* 저장 버튼 */}
        <ButtonContainer style={{ paddingBottom: insets.bottom }}>
          <SaveButton
            disabled={state.isLoading}
            onPress={handleSave}
            style={{
              backgroundColor: state.isLoading ? theme.text + "50" : "#007AFF",
              opacity: state.isLoading ? 0.6 : 1,
              shadowColor: "#007AFF",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 5,
            }}
          >
            {state.isLoading ? (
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
      {state.isLoading && (
        <LoadingOverlay>
          <ActivityIndicator size="large" color="white" />
        </LoadingOverlay>
      )}

      {/* 모달들 */}
      <SelectModal
        visible={modalState.showCurrencyModal}
        title={t("addSubscription.selectCurrency")}
        options={currencies}
        selectedValue={editData.currency}
        onSelect={(value) => updateEditData("currency", value)}
        onClose={() => updateModalState("showCurrencyModal", false)}
        closeText={t("common.close")}
      />

      <SelectModal
        visible={modalState.showCategoryModal}
        title={t("addSubscription.selectCategory")}
        options={categories}
        selectedValue={editData.category}
        onSelect={(value) => updateEditData("category", value)}
        onClose={() => updateModalState("showCategoryModal", false)}
        closeText={t("common.close")}
      />

      <SelectModal
        visible={modalState.showBillingCycleModal}
        title={t("addSubscription.paymentCycle")}
        options={billingCycles}
        selectedValue={editData.billingCycle}
        onSelect={(value) => updateEditData("billingCycle", value)}
        onClose={() => updateModalState("showBillingCycleModal", false)}
        closeText={t("common.close")}
      />

      <SelectModal
        visible={modalState.showPaymentMethodModal}
        title={t("addSubscription.selectPaymentMethod")}
        options={paymentMethods}
        selectedValue={editData.paymentMethod}
        onSelect={(value) => updateEditData("paymentMethod", value)}
        onClose={() => updateModalState("showPaymentMethodModal", false)}
        closeText={t("common.close")}
      />

      <ColorSelectionModal
        visible={modalState.showColorModal}
        selectedColor={editData.selectedColor}
        customColorInput={editData.customColorInput}
        onColorSelect={(value) => updateEditData("selectedColor", value)}
        onCustomColorChange={(value) =>
          updateEditData("customColorInput", value)
        }
        onClose={() => updateModalState("showColorModal", false)}
      />

      {/* 색상 선택 모달은 별도 컴포넌트로 분리 예정 */}
    </Container>
  );
};

export default AddSubscriptionScreen;
