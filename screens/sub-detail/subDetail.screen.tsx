import {
  ActivityIndicator,
  Dimensions,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SubDetailScreenProps } from "../../types/screens/sub-detail";
import { _borderRadius, _spacing, clampedSize } from "../../utils/responsive";
import { styled } from "styled-components";
import { useTheme } from "../../context/ThemeProvider";
import { useTranslation } from "../../hooks/useTranslation";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  FormField,
  PickerField,
  SelectModal,
  SectionCard,
} from "../../components/form-components";
import {
  getCategories,
  getCurrencies,
  getBillingCycles,
  getPaymentMethods,
} from "../../utils/subscriptionOptions";
import { getIconById } from "../../components/Icons";
import { ColorSelectionModal } from "../../components/form-components";

// 화면 크기 가져오기
const { width: WIDTH } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _formPadding = _spacing * 1.67;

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

const SubDetailScreen = (props: SubDetailScreenProps) => {
  const { isDark, theme } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const {
    state,
    editData,
    modalState,
    getShadowStyle,
    getInputBorderColor,
    getCategoryLabel,
    getCurrencyLabel,
    getCycleLabel,
    getPaymentMethodLable,
    formatPrice,
    handlePriceChange,
    enterEditMode,
    handleSave,
    handleCancel,
    setEditData,
    setModalState,
    setFocusedField,
    onNavigateToIconSelection,
  } = props;

  const { isEditMode, isSaving, originalSubscription } = state;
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
    customColorInput,
  } = editData;

  const {
    showCategoryModal,
    showCurrencyModal,
    showBillingCycleModal,
    showPaymentMethodModal,
    showColorModal,
  } = modalState;

  // 옵션 데이터
  const categories = getCategories(t);
  const currencies = getCurrencies(t);
  const billingCycles = getBillingCycles(t);
  const paymentMethods = getPaymentMethods(t);

  // 모달 토글 헬퍼
  const toggleModal = (modalKey: keyof typeof modalState, value: boolean) => {
    setModalState((prev) => ({ ...prev, [modalKey]: value }));
  };

  // 편집 데이터 업데이트 헬퍼
  const updateEditData = (key: keyof typeof editData, value: string) => {
    setEditData((prev) => ({ ...prev, [key]: value }));
  };

  if (!originalSubscription) return null;

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <ContentContainer
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <FormContainer>
          {/* 기본 정보 섹션 */}
          <SectionCard
            title={t("addSubscription.basicInfo")}
            shadowStyle={getShadowStyle()}
          >
            <FormField
              label={t("addSubscription.serviceName")}
              value={serviceName}
              displayValue={originalSubscription.serviceName}
              isEditMode={isEditMode}
              onChangeText={(text) => updateEditData("serviceName", text)}
              placeholder={t("addSubscription.serviceName")}
              maxLength={50}
              borderColor={getInputBorderColor("serviceName")}
              onFocus={() => setFocusedField("serviceName")}
              onBlur={() => setFocusedField("")}
            />

            <PickerField
              label={t("addSubscription.category")}
              value={category}
              displayValue={getCategoryLabel(
                isEditMode ? category : originalSubscription.category ?? ""
              )}
              isEditMode={isEditMode}
              onPress={() => toggleModal("showCategoryModal", true)}
              hasValue={!!category}
              noMarginBottom={!(isEditMode && category === "other")}
            />

            {/* 커스텀 카테고리 입력 */}
            {isEditMode && category === "other" && (
              <FormField
                label={t("addSubscription.categoryName")}
                value={customCategory}
                isEditMode={isEditMode}
                onChangeText={(text) => updateEditData("customCategory", text)}
                placeholder={t("addSubscription.categoryPlaceholder")}
                maxLength={50}
                borderColor={getInputBorderColor("customCategory")}
                onFocus={() => setFocusedField("customCategory")}
                onBlur={() => setFocusedField("")}
                noMarginBottom
              />
            )}
          </SectionCard>

          {/* 디자인 섹션 */}
          <SectionCard title={t("design.title")} shadowStyle={getShadowStyle()}>
            <PickerField
              label={t("design.pointColor")}
              value={selectedColor}
              displayValue={t("design.selectedColor")}
              isEditMode={isEditMode}
              onPress={() => toggleModal("showColorModal", true)}
              hasValue={true}
              leftIcon={
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: isEditMode
                      ? selectedColor
                      : originalSubscription.color ?? "#007AFF",
                  }}
                />
              }
            />

            <PickerField
              label={t("design.icon")}
              value={selectedIcon}
              displayValue={
                getIconById(
                  isEditMode
                    ? selectedIcon
                    : originalSubscription.icon ?? "play"
                )?.name || t("design.selectIconTitle")
              }
              isEditMode={isEditMode}
              onPress={onNavigateToIconSelection}
              hasValue={!!selectedIcon}
              leftIcon={(() => {
                const iconId = isEditMode
                  ? selectedIcon
                  : originalSubscription.icon ?? "play";
                const icon = getIconById(iconId);
                if (icon) {
                  const IconComponent = icon.Icon;
                  return <IconComponent size={24} color={icon.color} />;
                }
                return null;
              })()}
              noMarginBottom
            />
          </SectionCard>

          {/* 요금 정보 섹션 */}
          <SectionCard
            title={t("addSubscription.pricingInfo")}
            shadowStyle={getShadowStyle()}
          >
            <FormField
              label={t("addSubscription.price")}
              value={price ? formatPrice(parseInt(price, 10)) : ""}
              displayValue={formatPrice(originalSubscription.price)}
              isEditMode={isEditMode}
              onChangeText={handlePriceChange}
              placeholder={t("addSubscription.price")}
              keyboardType="numeric"
              borderColor={getInputBorderColor("price")}
              onFocus={() => setFocusedField("price")}
              onBlur={() => setFocusedField("")}
            />

            <PickerField
              label={t("addSubscription.currency")}
              value={currency}
              displayValue={getCurrencyLabel(
                isEditMode ? currency : originalSubscription.currency
              )}
              isEditMode={isEditMode}
              onPress={() => toggleModal("showCurrencyModal", true)}
              noMarginBottom
            />
          </SectionCard>

          {/* 결제 정보 섹션 */}
          <SectionCard
            title={t("addSubscription.paymentInfo")}
            shadowStyle={getShadowStyle()}
          >
            <PickerField
              label={t("addSubscription.paymentCycle")}
              value={billingCycle}
              displayValue={getCycleLabel(
                isEditMode ? billingCycle : originalSubscription.billingCycle
              )}
              isEditMode={isEditMode}
              onPress={() => toggleModal("showBillingCycleModal", true)}
            />

            <FormField
              label={t("addSubscription.monthlyPaymentDate")}
              value={paymentDate}
              displayValue={
                originalSubscription.paymentDate
                  ? t("dashboard.monthlyPaymentDay", {
                      day: originalSubscription.paymentDate.toString(),
                    })
                  : "-"
              }
              isEditMode={isEditMode}
              onChangeText={(text) => {
                const numericValue = text.replace(/[^0-9]/g, "");
                updateEditData("paymentDate", numericValue);
              }}
              placeholder="1-31"
              keyboardType="numeric"
              maxLength={2}
              borderColor={getInputBorderColor("paymentDate")}
              onFocus={() => setFocusedField("paymentDate")}
              onBlur={() => setFocusedField("")}
            />

            <PickerField
              label={t("addSubscription.paymentMethod")}
              value={paymentMethod}
              displayValue={getPaymentMethodLable(
                isEditMode
                  ? paymentMethod
                  : originalSubscription.paymentMethod ?? ""
              )}
              isEditMode={isEditMode}
              onPress={() => toggleModal("showPaymentMethodModal", true)}
              hasValue={!!paymentMethod}
              noMarginBottom
            />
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
      <SelectModal
        visible={showCategoryModal}
        title={t("addSubscription.selectCategory")}
        options={categories}
        selectedValue={category}
        onSelect={(value) => updateEditData("category", value)}
        onClose={() => toggleModal("showCategoryModal", false)}
        closeText={t("common.close")}
      />

      {/* 통화 선택 모달 */}
      <SelectModal
        visible={showCurrencyModal}
        title={t("addSubscription.selectCurrency")}
        options={currencies}
        selectedValue={currency}
        onSelect={(value) => updateEditData("currency", value)}
        onClose={() => toggleModal("showCurrencyModal", false)}
        closeText={t("common.close")}
      />

      {/* 결제 주기 선택 모달 */}
      <SelectModal
        visible={showBillingCycleModal}
        title={t("addSubscription.paymentCycle")}
        options={billingCycles}
        selectedValue={billingCycle}
        onSelect={(value) => updateEditData("billingCycle", value)}
        onClose={() => toggleModal("showBillingCycleModal", false)}
        closeText={t("common.close")}
      />

      {/* 결제 수단 선택 모달 */}
      <SelectModal
        visible={showPaymentMethodModal}
        title={t("addSubscription.selectPaymentMethod")}
        options={paymentMethods}
        selectedValue={paymentMethod}
        onSelect={(value) => updateEditData("paymentMethod", value)}
        onClose={() => toggleModal("showPaymentMethodModal", false)}
        closeText={t("common.close")}
      />

      {/* 색상 선택 모달 */}
      <ColorSelectionModal
        visible={showColorModal}
        selectedColor={selectedColor}
        customColorInput={customColorInput}
        onColorSelect={(value) => updateEditData("selectedColor", value)}
        onCustomColorChange={(value) =>
          updateEditData("customColorInput", value)
        }
        onClose={() => toggleModal("showColorModal", false)}
      />
    </Container>
  );
};

export default SubDetailScreen;
