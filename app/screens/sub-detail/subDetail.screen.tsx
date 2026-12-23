// 구독 상세 (DESIGN.md Detail Block, Lists, Inputs, Buttons, Overlays)
// 보기: 내비게이션(iOS 유리 버튼 / Android 앱 바) → 구독 색 블록(아이콘·D-n·이름·금액·다음 결제·진행 막대)
//       → 1년이면 얼마인지와 전체 비율 → 결제일·결제 수단·통화·카테고리 → 구독 삭제
// 수정: 기본 정보(서비스 이름·카테고리) → 요금 정보(통화·요금) → 결제 정보(결제 주기·결제일·결제 수단) → 디자인(아이콘·포인트 색상)
//       iOS는 inset-grouped FormRow, Android는 M3 outlined 필드와 노출형 드롭다운

import { Pencil } from "lucide-react-native";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { type SharedValue, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "../../components/Button";
import ColorPicker, { useColorName } from "../../components/ColorPicker";
import ConfirmDialog from "../../components/ConfirmDialog";
import { DetailBlock, EquivalentCard } from "../../components/DetailBlock";
import { FormNavRow, FormTextRow } from "../../components/FormRow";
import FormSelect from "../../components/FormSelect";
import IconTile, { useIconName } from "../../components/IconTile";
import { DestructiveRow, InfoRow } from "../../components/InfoRow";
import ListGroup from "../../components/ListGroup";
import NavBar from "../../components/NavBar";
import NavListItem from "../../components/NavListItem";
import { OutlinedTextField } from "../../components/OutlinedField";
import type { SelectMenuOption } from "../../components/SelectMenu";
import TopAppBar from "../../components/TopAppBar";
import { useTokenColors } from "../../components/useTokenColors";
import type { SubscriptionBillingCycle, Weekday } from "../../domain/billing";
import { buildDetailModel } from "../../domain/detail";
import { currencyDecimals, currencySymbol } from "../../domain/money";
import type { FormErrors, SubscriptionForm } from "../../domain/subscriptionForm";
import { formatPriceInput } from "../../domain/subscriptionForm";
import { useTranslation } from "../../hooks/useTranslation";
import { useBottomContentPadding } from "../../navigations/tabBarInset";
import type { Subscription } from "../../types/Subscription";
import { billingWhenLabel } from "../../utils/billingLabel";
import {
  categoryLabel,
  currencyLabel,
  fxNoteFor,
  isKnownValue as known,
  methodLabel,
} from "../../utils/subscriptionLabels";
import {
  BILLING_CYCLE_VALUES,
  CATEGORY_VALUES,
  CURRENCY_VALUES,
  PAYMENT_METHOD_VALUES,
} from "../../utils/subscriptionOptions";
import type { DetailData } from "./useSubscriptionDetail";

const IS_ANDROID = Platform.OS === "android";

export type DetailMenuKey = "category" | "currency" | "cycle" | "weekday" | "paymentMethod";

interface SubDetailScreenProps {
  data: DetailData;
  editing: boolean;
  form: SubscriptionForm | null;
  errors: FormErrors;
  saveDisabled: boolean;
  openMenu: DetailMenuKey | null;
  onOpenMenuChange: (key: DetailMenuKey | null) => void;
  onBack: () => void;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSave: () => void;
  onDelete: () => void;
  onChangeName: (text: string) => void;
  onChangeCategory: (value: string) => void;
  onChangeCurrency: (value: string) => void;
  onChangePrice: (text: string) => void;
  onChangeCycle: (value: SubscriptionBillingCycle) => void;
  onChangeDay: (text: string) => void;
  onChangeWeekday: (value: Weekday) => void;
  onChangePaymentMethod: (value: string) => void;
  onOpenIcon: () => void;
  colorModal: {
    visible: boolean;
    open: () => void;
    close: () => void;
    onSelect: (color: string) => void;
  };
  deleteDialog: { open: boolean; onOpenChange: (open: boolean) => void; onConfirm: () => void };
  onLongPressTitle?: () => void;
}

// ---------- 공용 조각 ----------

/** 묶음 위 머리 글자 (Footnote ink-2) */
function GroupTitle({ title, first = false }: { title: string; first?: boolean }) {
  return (
    <Text
      className={`type-footnote text-ink-2 px-5 mb-1.5 ${first ? "mt-4" : "mt-5"}`}
      accessibilityRole="header"
    >
      {title}
    </Text>
  );
}

// ---------- 보기 ----------

function ViewBody({
  data,
  subscription: sub,
  fills,
  onDelete,
}: {
  data: DetailData;
  subscription: Subscription;
  fills: { cycle: SharedValue<number>; share: SharedValue<number> };
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const { today, rates, display } = data;
  const currency = (sub.currency || "KRW").toUpperCase();
  const notSet = t("detail.notSet");
  const model = buildDetailModel(sub, data.subscriptions, { today, rates, display });
  return (
    <>
      <DetailBlock
        subscription={sub}
        model={model}
        today={today}
        display={display}
        fill={fills.cycle}
      />
      <EquivalentCard model={model} fill={fills.share} />
      <ListGroup separatorInset="inset" className="mt-4">
        {/* "매월 5일"처럼 주기가 함께 들어 있어 결제 주기 줄을 따로 두지 않음 */}
        <InfoRow
          label={t("detail.paymentDay")}
          value={model.payment ? billingWhenLabel(sub, t) : notSet}
        />
        <InfoRow
          label={t("addSubscription.paymentMethod")}
          value={methodLabel(sub.paymentMethod, t) || notSet}
        />
        <InfoRow
          label={t("addSubscription.currency")}
          value={currencyLabel(currency, t)}
          note={fxNoteFor(currency, display, rates, t)}
        />
        <InfoRow
          label={t("addSubscription.category")}
          value={categoryLabel(sub.category, t) || notSet}
        />
      </ListGroup>
      <ListGroup separatorInset="text" className="mt-4">
        <DestructiveRow label={t("detail.delete")} onPress={onDelete} />
      </ListGroup>
    </>
  );
}

// ---------- 수정 ----------

/** 메뉴 하나를 여닫는 FormSelect (열린 메뉴는 화면에 하나만) */
function Picker<V extends string>({
  menuKey,
  openMenu,
  onOpenMenuChange,
  ...rest
}: {
  menuKey: DetailMenuKey;
  label: string;
  value: V | "";
  options: readonly SelectMenuOption<V>[];
  onChange: (value: V) => void;
  placeholder?: string;
  openMenu: DetailMenuKey | null;
  onOpenMenuChange: (key: DetailMenuKey | null) => void;
}) {
  return (
    <FormSelect
      {...rest}
      isOpen={openMenu === menuKey}
      onOpenChange={(next) => onOpenMenuChange(next ? menuKey : null)}
    />
  );
}

function EditBody(props: SubDetailScreenProps) {
  const { t } = useTranslation();
  const iconNameOf = useIconName();
  const colorName = useColorName();
  const { form, errors, openMenu, onOpenMenuChange } = props;
  if (!form) return null;
  const menu = { openMenu, onOpenMenuChange };

  const categoryOptions: SelectMenuOption<string>[] = CATEGORY_VALUES.map((v) => ({
    value: v,
    label: t(`addSubscription.categories.${v}`),
  }));
  // 예전에 직접 입력한 카테고리는 목록 맨 앞에 그대로 보여 줌
  if (form.category && !known(CATEGORY_VALUES, form.category)) {
    categoryOptions.unshift({ value: form.category, label: form.category });
  }
  const currencyOptions = CURRENCY_VALUES.map((v) => ({
    value: v as string,
    label: currencyLabel(v, t),
  }));
  const cycleOptions = BILLING_CYCLE_VALUES.map((v) => ({
    value: v,
    label: t(`addSubscription.cycles.${v}`),
  }));
  const weekdayNames = t("home.list.weekdays").split(",");
  const weekdayOptions = weekdayNames.map((label, i) => ({ value: String(i), label }));
  const methodOptions: SelectMenuOption<string>[] = PAYMENT_METHOD_VALUES.map((v) => ({
    value: v,
    label: t(`addSubscription.paymentMethods.${v}`),
  }));
  if (form.paymentMethod && !known(PAYMENT_METHOD_VALUES, form.paymentMethod)) {
    methodOptions.unshift({ value: form.paymentMethod, label: form.paymentMethod });
  }

  const err = (code?: string) => (code ? t(`detail.errors.${code}`) : undefined);
  const errA11y = (code?: string) =>
    code ? t("detail.a11y.error", { message: t(`detail.errors.${code}`) }) : undefined;
  const prefix = currencySymbol(form.currency) ?? undefined;
  const priceKeyboard = currencyDecimals(form.currency) > 0 ? "decimal-pad" : "number-pad";
  const dayLabel = t(
    form.billingCycle === "yearly" ? "detail.paymentDayYearly" : "detail.paymentDayMonthly",
  );
  const iconName = iconNameOf(form.icon);

  const nameField = {
    label: t("addSubscription.serviceName"),
    value: form.serviceName,
    onChangeText: props.onChangeName,
    placeholder: t("addSubscription.serviceNamePlaceholder"),
    maxLength: 60,
    error: err(errors.serviceName),
    errorA11y: errA11y(errors.serviceName),
  };
  const priceField = {
    label: t("addSubscription.price"),
    value: formatPriceInput(form.price),
    onChangeText: props.onChangePrice,
    placeholder: t("addSubscription.pricePlaceholder"),
    prefix,
    keyboardType: priceKeyboard as "decimal-pad" | "number-pad",
    error: err(errors.price),
    errorA11y: errA11y(errors.price),
  };
  const dayField = {
    label: dayLabel,
    value: form.paymentDate,
    onChangeText: props.onChangeDay,
    placeholder: t("detail.dayPlaceholder"),
    keyboardType: "number-pad" as const,
    maxLength: 2,
    // 두 자리뿐이라 들어가면 전체 선택: 숫자 사이를 눌러도 새로 친 값으로 바로 바뀜 (그대로면 꽉 차서 입력이 막힘)
    selectTextOnFocus: true,
    error: err(errors.paymentDate),
    errorA11y: errA11y(errors.paymentDate),
  };

  const categoryPicker = (
    <Picker
      menuKey="category"
      label={t("addSubscription.category")}
      value={form.category}
      options={categoryOptions}
      onChange={props.onChangeCategory}
      placeholder={t("addSubscription.selectCategory")}
      {...menu}
    />
  );
  const currencyPicker = (
    <Picker
      menuKey="currency"
      label={t("addSubscription.currency")}
      value={form.currency}
      options={currencyOptions}
      onChange={props.onChangeCurrency}
      {...menu}
    />
  );
  const cyclePicker = (
    <Picker
      menuKey="cycle"
      label={t("addSubscription.paymentCycle")}
      value={form.billingCycle}
      options={cycleOptions}
      onChange={props.onChangeCycle}
      {...menu}
    />
  );
  const weekdayPicker = (
    <Picker
      menuKey="weekday"
      label={t("detail.paymentWeekday")}
      value={String(form.paymentWeekday)}
      options={weekdayOptions}
      onChange={(v) => props.onChangeWeekday(Number(v) as Weekday)}
      {...menu}
    />
  );
  const methodPicker = (
    <Picker
      menuKey="paymentMethod"
      label={t("addSubscription.paymentMethod")}
      value={form.paymentMethod}
      options={methodOptions}
      onChange={props.onChangePaymentMethod}
      placeholder={t("addSubscription.selectPaymentMethod")}
      {...menu}
    />
  );
  const weekly = form.billingCycle === "weekly";
  const colorA11y = `${t("design.pointColor")}, ${colorName(form.color)}`;

  if (IS_ANDROID) {
    return (
      <View className="pb-2">
        <GroupTitle title={t("addSubscription.basicInfo")} first />
        <View className="gap-6 mt-2">
          <OutlinedTextField {...nameField} />
          {categoryPicker}
        </View>
        <GroupTitle title={t("addSubscription.pricingInfo")} />
        <View className="gap-6 mt-2">
          {currencyPicker}
          <OutlinedTextField {...priceField} />
        </View>
        <GroupTitle title={t("addSubscription.paymentInfo")} />
        <View className="gap-6 mt-2">
          {cyclePicker}
          {weekly ? weekdayPicker : <OutlinedTextField {...dayField} />}
          {methodPicker}
        </View>
        <GroupTitle title={t("design.title")} />
        <NavListItem
          leading={<IconTile color={form.color} icon={form.icon} />}
          label={t("design.icon")}
          value={iconName}
          onPress={props.onOpenIcon}
          accessibilityLabel={`${t("design.icon")}, ${iconName}`}
        />
        <NavListItem
          leading={<View className="size-6 rounded-full" style={{ backgroundColor: form.color }} />}
          label={t("design.pointColor")}
          value={form.color.toUpperCase()}
          onPress={props.colorModal.open}
          accessibilityLabel={colorA11y}
        />
      </View>
    );
  }

  return (
    <View>
      <GroupTitle title={t("addSubscription.basicInfo")} first />
      <ListGroup separatorInset="text">
        <FormTextRow {...nameField} returnKeyType="done" />
        {categoryPicker}
      </ListGroup>
      <GroupTitle title={t("addSubscription.pricingInfo")} />
      <ListGroup separatorInset="text">
        {currencyPicker}
        <FormTextRow {...priceField} />
      </ListGroup>
      <GroupTitle title={t("addSubscription.paymentInfo")} />
      <ListGroup separatorInset="text">
        {cyclePicker}
        {weekly ? weekdayPicker : <FormTextRow {...dayField} />}
        {methodPicker}
      </ListGroup>
      <GroupTitle title={t("design.title")} />
      <ListGroup separatorInset="text">
        <FormNavRow
          label={t("design.icon")}
          value={<IconTile color={form.color} icon={form.icon} />}
          onPress={props.onOpenIcon}
          accessibilityLabel={`${t("design.icon")}, ${iconName}`}
        />
        <FormNavRow
          label={t("design.pointColor")}
          value={
            <>
              <View className="size-6 rounded-full" style={{ backgroundColor: form.color }} />
              <Text className="type-body text-ink-2">{form.color.toUpperCase()}</Text>
            </>
          }
          onPress={props.colorModal.open}
          accessibilityLabel={colorA11y}
        />
      </ListGroup>
    </View>
  );
}

// ---------- 화면 ----------

export default function SubDetailScreen(props: SubDetailScreenProps) {
  const insets = useSafeAreaInsets();
  // 탭 스택 안에 있어 하단 탭 바 아래까지 그려짐 → 마지막 행(구독 삭제)이 탭 바에 가리지 않게 비움
  const bottomPadding = useBottomContentPadding(32);
  const { t } = useTranslation();
  const { ink } = useTokenColors();
  const { data, editing } = props;
  const title = t(editing ? "detail.editTitle" : "detail.title");
  const ready = data.status === "ready" && data.subscription != null;
  // 막대 위치는 화면이 가짐: 열 때 한 번 차오르고, 수정하고 돌아오면 이전 값에서 새 값으로 움직임
  const fills = { cycle: useSharedValue(0), share: useSharedValue(0) };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {IS_ANDROID ? (
        <TopAppBar
          title={title}
          onLongPressTitle={props.onLongPressTitle}
          navigation={
            editing
              ? { kind: "close", label: t("detail.cancel"), onPress: props.onCancelEdit }
              : { kind: "back", label: t("detail.back"), onPress: props.onBack }
          }
          action={
            !ready
              ? undefined
              : editing
                ? { label: t("detail.save"), onPress: props.onSave, disabled: props.saveDisabled }
                : {
                    label: t("detail.edit"),
                    onPress: props.onEdit,
                    icon: <Pencil size={22} color={ink} />,
                  }
          }
        />
      ) : (
        <View className="pt-1 pb-1">
          <NavBar
            title={title}
            onLongPressTitle={props.onLongPressTitle}
            leading={
              editing
                ? { kind: "text", label: t("detail.cancel"), onPress: props.onCancelEdit }
                : { kind: "back", label: t("detail.back"), onPress: props.onBack }
            }
            trailing={
              !ready
                ? undefined
                : editing
                  ? {
                      kind: "confirm",
                      label: t("detail.done"),
                      onPress: props.onSave,
                      disabled: props.saveDisabled,
                    }
                  : { kind: "text", label: t("detail.edit"), onPress: props.onEdit }
            }
          />
        </View>
      )}

      {/* Android는 화면 끝까지 그리므로(edge-to-edge) 창이 줄지 않음 → 키보드만큼 아래를 비움. iOS는 스크롤 인셋으로 처리 */}
      <KeyboardAvoidingView className="flex-1" behavior={IS_ANDROID ? "padding" : undefined}>
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ paddingTop: 4, paddingBottom: bottomPadding }}
        >
          {ready && data.subscription ? (
            editing ? (
              <EditBody {...props} />
            ) : (
              <ViewBody
                data={data}
                subscription={data.subscription}
                fills={fills}
                onDelete={props.onDelete}
              />
            )
          ) : data.status === "notFound" || data.status === "error" ? (
            <View className="mx-4 mt-2 p-4 rounded-panel bg-surface gap-3">
              <Text className="type-headline text-ink">
                {t(data.status === "notFound" ? "detail.notFound" : "detail.loadError")}
              </Text>
              {data.status === "error" ? (
                <Button variant="outline" label={t("detail.retry")} onPress={data.reload} />
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {IS_ANDROID && data.subscription ? (
        <ConfirmDialog
          isOpen={props.deleteDialog.open}
          onOpenChange={props.deleteDialog.onOpenChange}
          title={t("detail.deleteTitle", { name: data.subscription.serviceName })}
          message={t("detail.deleteMessage")}
          cancelLabel={t("detail.cancel")}
          confirmLabel={t("detail.deleteConfirm")}
          destructive
          onConfirm={props.deleteDialog.onConfirm}
        />
      ) : null}

      {props.form ? (
        <ColorPicker
          visible={props.colorModal.visible}
          selected={props.form.color}
          onSelect={props.colorModal.onSelect}
          onClose={props.colorModal.close}
        />
      ) : null}
    </View>
  );
}
