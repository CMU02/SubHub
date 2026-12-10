// 구독 추가 v2 (Figma add-form·add-form-error·add-category·add-color, DESIGN.md Inputs, Lists → FormRow iOS, Navigation)
// 순서: (사진으로 채웠으면 안내) → 기본 정보(서비스 이름·카테고리) → 요금 정보(요금·통화, 환율 안내)
//       → 결제 정보(결제 주기·결제일 또는 요일·결제 수단) → 디자인(아이콘·포인트 색상, 선택)
// - iOS: 시트. 유리 취소 / 구독 추가 / 민트 추가. sheet-grouped 바탕 위 inset-grouped FormRow
// - Android: M3 전체 화면 대화상자. ✕ / 구독 추가 / 저장(brand-ink). surface 바탕 위 M3 outlined 필드
// 사진(OCR)이 채운 칸에는 "AI로 채움" (iOS 라벨 아래, Android 필드 아래). 사용자가 고치면 사라짐

import { Sparkles } from "lucide-react-native";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import ColorPicker, { useColorName } from "../../components/ColorPicker";
import {
  CurrencyPill,
  FormAmountRow,
  FormNavRow,
  FormSegmentRow,
  FormTextRow,
  type Provenance,
} from "../../components/FormRow";
import FormSelect from "../../components/FormSelect";
import IconTile, { useIconName } from "../../components/IconTile";
import ListGroup from "../../components/ListGroup";
import NavBar from "../../components/NavBar";
import NavListItem from "../../components/NavListItem";
import { OutlinedSelectField, OutlinedTextField } from "../../components/OutlinedField";
import ProvenanceTag from "../../components/ProvenanceTag";
import Segmented from "../../components/Segmented";
import SelectMenu, { type SelectMenuOption } from "../../components/SelectMenu";
import TopAppBar from "../../components/TopAppBar";
import { useTokenColors } from "../../components/useTokenColors";
import type { SubscriptionBillingCycle, Weekday } from "../../domain/billing";
import { currencyDecimals, currencySymbol } from "../../domain/money";
import type { AiFilledField, FormErrors, SubscriptionForm } from "../../domain/subscriptionForm";
import { formatPriceInput } from "../../domain/subscriptionForm";
import { useTranslation } from "../../hooks/useTranslation";
import { useBottomContentPadding, useScreenTopInset } from "../../navigations/tabBarInset";
import { currencyLabel, isKnownValue } from "../../utils/subscriptionLabels";
import {
  BILLING_CYCLE_VALUES,
  CATEGORY_VALUES,
  CURRENCY_VALUES,
  PAYMENT_METHOD_VALUES,
} from "../../utils/subscriptionOptions";

const IS_ANDROID = Platform.OS === "android";

export type AddMenuKey = "category" | "currency" | "weekday" | "paymentMethod";

interface AddSubscriptionScreenProps {
  form: SubscriptionForm;
  errors: FormErrors;
  aiFilled: ReadonlySet<AiFilledField>;
  /** 채운 칸의 출처: 사진(ai)이면 "AI로 채움", 인기 서비스 목록(preset)이면 "목록에서 채움" */
  provenanceKind: "ai" | "preset";
  /** 사진에서 채운 폼이면 맨 위 안내 */
  showAiBanner: boolean;
  /** "≈ ₩29,000" (외화일 때) */
  convertedLabel?: string;
  /** "환율 1,450원/$ 기준" (외화일 때) */
  fxNote?: string;
  saving: boolean;
  openMenu: AddMenuKey | null;
  onOpenMenuChange: (key: AddMenuKey | null) => void;
  onCancel: () => void;
  onSave: () => void;
  onChangeName: (text: string) => void;
  onChangeCategory: (value: string) => void;
  onChangeCurrency: (value: string) => void;
  onChangePrice: (text: string) => void;
  onBlurPrice: () => void;
  onChangeCycle: (value: SubscriptionBillingCycle) => void;
  onChangeDay: (text: string) => void;
  onChangeWeekday: (value: Weekday) => void;
  onChangePaymentMethod: (value: string) => void;
  onOpenIcon: () => void;
  colorPicker: {
    visible: boolean;
    open: () => void;
    close: () => void;
    onSelect: (color: string) => void;
  };
}

/** 묶음 위 머리 글자. iOS는 inset-grouped 머리(Footnote ink-2, 카드 안쪽 글자 선과 맞춘 32), Android는 Body Strong ink */
function GroupTitle({ title, first = false }: { title: string; first?: boolean }) {
  return IS_ANDROID ? (
    <Text
      className={`type-body-strong text-ink px-4 mb-4 ${first ? "mt-4" : "mt-7"}`}
      accessibilityRole="header"
    >
      {title}
    </Text>
  ) : (
    <Text
      className={`type-footnote text-ink-2 px-8 mb-2 ${first ? "mt-3" : "mt-6"}`}
      accessibilityRole="header"
    >
      {title}
    </Text>
  );
}

/** 사진으로 채웠다는 안내 (sparkles + Footnote ink-2) */
function AiBanner({ text }: { text: string }) {
  const { brandInk } = useTokenColors();
  return (
    <View
      className={`flex-row gap-3 ${IS_ANDROID ? "items-center px-6 pt-2 pb-1" : "items-start px-8 pt-1"}`}
    >
      <Sparkles size={IS_ANDROID ? 24 : 18} color={brandInk} />
      <Text className="type-footnote text-ink-2 flex-1">{text}</Text>
    </View>
  );
}

/** Android 필드 아래 줄: 왼쪽 출처 표시("AI로 채움"·"목록에서 채움"), 오른쪽 환산 금액 */
function Supporting({ provenance, right }: { provenance?: Provenance; right?: string }) {
  if (!provenance && !right) return null;
  return (
    <View className="flex-row items-center justify-between px-4 mt-1.5">
      {provenance ? (
        <ProvenanceTag
          label={provenance.label}
          accessibilityLabel={provenance.accessibilityLabel}
          kind={provenance.kind}
        />
      ) : (
        <View />
      )}
      {right ? <Text className="type-footnote text-ink-2">{right}</Text> : null}
    </View>
  );
}

function Swatch({ color }: { color: string }) {
  // 구독 색은 사용자 데이터라 인라인 style로 칠함
  return <View className="size-6 rounded-full" style={{ backgroundColor: color }} />;
}

export default function AddSubscriptionScreen(props: AddSubscriptionScreenProps) {
  const { t } = useTranslation();
  const iconNameOf = useIconName();
  const colorName = useColorName();
  const topInset = useScreenTopInset();
  const bottomPadding = useBottomContentPadding(32);
  const { form, errors, aiFilled, openMenu, onOpenMenuChange } = props;

  const provenance: Provenance =
    props.provenanceKind === "preset"
      ? {
          label: t("addForm.presetFilled"),
          accessibilityLabel: t("addForm.presetFilledA11y"),
          kind: "preset",
        }
      : {
          label: t("addForm.aiFilled"),
          accessibilityLabel: t("addForm.aiFilledA11y"),
          kind: "ai",
        };
  const tagFor = (field: AiFilledField): Provenance | undefined =>
    aiFilled.has(field) ? provenance : undefined;
  const menu = (key: AddMenuKey) => ({
    isOpen: openMenu === key,
    onOpenChange: (open: boolean) => onOpenMenuChange(open ? key : null),
  });

  // ---------- 선택지 ----------
  const categoryOptions: SelectMenuOption<string>[] = CATEGORY_VALUES.map((v) => ({
    value: v,
    label: t(`addSubscription.categories.${v}`),
  }));
  // 사진에서 읽은 모르는 카테고리는 목록 맨 앞에 그대로 보여 줌
  if (form.category && !isKnownValue(CATEGORY_VALUES, form.category)) {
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
  const weekdayOptions = t("home.list.weekdays")
    .split(",")
    .map((label, i) => ({ value: String(i), label }));
  const methodOptions = PAYMENT_METHOD_VALUES.map((v) => ({
    value: v as string,
    label: t(`addSubscription.paymentMethods.${v}`),
  }));

  // ---------- 공통 값 ----------
  const err = (code?: string) => (code ? t(`detail.errors.${code}`) : undefined);
  const errA11y = (code?: string) =>
    code ? t("detail.a11y.error", { message: t(`detail.errors.${code}`) }) : undefined;
  const title = t("addForm.title");
  const weekly = form.billingCycle === "weekly";
  const dayLabel = t(
    form.billingCycle === "yearly" ? "detail.paymentDayYearly" : "detail.paymentDayMonthly",
  );
  const daySuffix = t("addForm.daySuffix");
  const priceKeyboard = currencyDecimals(form.currency) > 0 ? "decimal-pad" : "number-pad";
  const symbol = currencySymbol(form.currency) ?? undefined;
  const iconName = iconNameOf(form.icon);
  const iconA11y = `${t("design.icon")}, ${iconName}`;
  const colorA11y = `${t("design.pointColor")}, ${colorName(form.color)}`;
  const cycleLabel = t("addSubscription.paymentCycle");

  const nameField = {
    label: t("addSubscription.serviceName"),
    value: form.serviceName,
    onChangeText: props.onChangeName,
    placeholder: t("addSubscription.serviceNamePlaceholder"),
    maxLength: 60,
    error: err(errors.serviceName),
    errorA11y: errA11y(errors.serviceName),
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
    suffix: daySuffix || undefined,
    error: err(errors.paymentDate),
    errorA11y: errA11y(errors.paymentDate),
  };
  const priceField = {
    label: t("addSubscription.price"),
    value: formatPriceInput(form.price),
    onChangeText: props.onChangePrice,
    onBlur: props.onBlurPrice,
    // 원·엔은 "9,900", 달러·유로는 "9.99"처럼 통화의 소수 자릿수에 맞춘 자리표시
    placeholder: currencyDecimals(form.currency) > 0 ? "9.99" : "9,900",
    keyboardType: priceKeyboard as "decimal-pad" | "number-pad",
    error: err(errors.price),
    errorA11y: errA11y(errors.price),
  };

  const segmented = (
    <Segmented
      options={cycleOptions}
      value={form.billingCycle}
      onChange={props.onChangeCycle}
      groupLabel={cycleLabel}
    />
  );

  const header = IS_ANDROID ? (
    <TopAppBar
      title={title}
      navigation={{ kind: "close", label: t("addForm.close"), onPress: props.onCancel }}
      action={{ label: t("addForm.save"), onPress: props.onSave, disabled: props.saving }}
    />
  ) : (
    <View className="pt-3 pb-1">
      <NavBar
        title={title}
        leading={{ kind: "text", label: t("addForm.cancel"), onPress: props.onCancel }}
        trailing={{
          kind: "confirm",
          label: t("addForm.add"),
          onPress: props.onSave,
          disabled: props.saving,
        }}
      />
    </View>
  );

  let body: ReactNode;
  if (IS_ANDROID) {
    const field = { ground: "surface" as const };
    body = (
      <View>
        <GroupTitle title={t("addSubscription.basicInfo")} first />
        <View className="gap-5">
          <OutlinedTextField
            {...nameField}
            {...field}
            supporting={<Supporting provenance={tagFor("serviceName")} />}
          />
          <FormSelect
            label={t("addSubscription.category")}
            value={form.category}
            options={categoryOptions}
            onChange={props.onChangeCategory}
            placeholder={t("addSubscription.selectCategory")}
            provenance={tagFor("category")}
            supporting={<Supporting provenance={tagFor("category")} />}
            {...field}
            {...menu("category")}
          />
        </View>

        <GroupTitle title={t("addSubscription.pricingInfo")} />
        <View className="flex-row gap-3 mx-4">
          <OutlinedTextField
            {...priceField}
            {...field}
            prefix={symbol}
            prefixGap={false}
            containerClassName="flex-1"
            supporting={<Supporting provenance={tagFor("price")} right={props.convertedLabel} />}
          />
          <SelectMenu
            value={form.currency}
            options={currencyOptions}
            onChange={props.onChangeCurrency}
            {...menu("currency")}
          >
            <OutlinedSelectField
              label={t("addSubscription.currency")}
              valueLabel={form.currency}
              open={openMenu === "currency"}
              containerClassName="w-32"
              {...field}
            />
          </SelectMenu>
        </View>
        {props.fxNote ? (
          <Text className="type-footnote text-ink-2 px-8 mt-3">{props.fxNote}</Text>
        ) : null}

        <GroupTitle title={t("addSubscription.paymentInfo")} />
        <View className="flex-row items-center gap-2 px-5 mb-1">
          <Text className="type-caption text-ink-2">{cycleLabel}</Text>
          {tagFor("billingCycle") ? (
            <ProvenanceTag
              label={provenance.label}
              accessibilityLabel={provenance.accessibilityLabel}
              kind={provenance.kind}
            />
          ) : null}
        </View>
        <View className="mx-4">{segmented}</View>
        <View className="gap-5 mt-5">
          {weekly ? (
            <FormSelect
              label={t("detail.paymentWeekday")}
              value={String(form.paymentWeekday)}
              options={weekdayOptions}
              onChange={(v) => props.onChangeWeekday(Number(v) as Weekday)}
              provenance={tagFor("paymentDate")}
              supporting={<Supporting provenance={tagFor("paymentDate")} />}
              {...field}
              {...menu("weekday")}
            />
          ) : (
            <OutlinedTextField
              {...dayField}
              {...field}
              supporting={<Supporting provenance={tagFor("paymentDate")} />}
            />
          )}
          <FormSelect
            label={t("addSubscription.paymentMethod")}
            value={form.paymentMethod}
            options={methodOptions}
            onChange={props.onChangePaymentMethod}
            placeholder={t("addSubscription.selectPaymentMethod")}
            {...field}
            {...menu("paymentMethod")}
          />
        </View>

        <GroupTitle title={t("design.title")} />
        <NavListItem
          leading={<IconTile color={form.color} icon={form.icon} />}
          label={t("design.icon")}
          value={iconName}
          onPress={props.onOpenIcon}
          accessibilityLabel={iconA11y}
        />
        <NavListItem
          leading={<Swatch color={form.color} />}
          label={t("design.pointColor")}
          value={form.color.toUpperCase()}
          onPress={props.colorPicker.open}
          accessibilityLabel={colorA11y}
        />
      </View>
    );
  } else {
    body = (
      <View>
        <GroupTitle title={t("addSubscription.basicInfo")} first />
        <ListGroup separatorInset="text">
          <FormTextRow
            {...nameField}
            align="edge"
            returnKeyType="done"
            provenance={tagFor("serviceName")}
          />
          <FormSelect
            label={t("addSubscription.category")}
            value={form.category}
            options={categoryOptions}
            onChange={props.onChangeCategory}
            placeholder={t("addSubscription.selectCategory")}
            provenance={tagFor("category")}
            {...menu("category")}
          />
        </ListGroup>

        <GroupTitle title={t("addSubscription.pricingInfo")} />
        <ListGroup separatorInset="text">
          <FormAmountRow
            {...priceField}
            prefix={symbol}
            converted={props.convertedLabel}
            provenance={tagFor("price")}
            currency={
              <SelectMenu
                value={form.currency}
                options={currencyOptions}
                onChange={props.onChangeCurrency}
                {...menu("currency")}
              >
                <CurrencyPill
                  code={form.currency}
                  accessibilityLabel={t("addForm.currencyA11y", {
                    currency: currencyLabel(form.currency, t),
                  })}
                />
              </SelectMenu>
            }
          />
        </ListGroup>
        {props.fxNote ? (
          <Text className="type-footnote text-ink-2 px-8 mt-2">{props.fxNote}</Text>
        ) : null}

        <GroupTitle title={t("addSubscription.paymentInfo")} />
        <ListGroup separatorInset="text">
          <FormSegmentRow label={cycleLabel} provenance={tagFor("billingCycle")}>
            {segmented}
          </FormSegmentRow>
          {weekly ? (
            <FormSelect
              label={t("detail.paymentWeekday")}
              value={String(form.paymentWeekday)}
              options={weekdayOptions}
              onChange={(v) => props.onChangeWeekday(Number(v) as Weekday)}
              provenance={tagFor("paymentDate")}
              {...menu("weekday")}
            />
          ) : (
            <FormTextRow {...dayField} align="edge" provenance={tagFor("paymentDate")} />
          )}
          <FormSelect
            label={t("addSubscription.paymentMethod")}
            value={form.paymentMethod}
            options={methodOptions}
            onChange={props.onChangePaymentMethod}
            placeholder={t("addSubscription.selectPaymentMethod")}
            {...menu("paymentMethod")}
          />
        </ListGroup>

        <GroupTitle title={t("design.title")} />
        <ListGroup separatorInset="text">
          <FormNavRow
            label={t("design.icon")}
            value={<IconTile color={form.color} icon={form.icon} />}
            onPress={props.onOpenIcon}
            accessibilityLabel={iconA11y}
          />
          <FormNavRow
            label={t("design.pointColor")}
            value={
              <>
                <Swatch color={form.color} />
                <Text className="type-body text-ink-2 ml-1">{form.color.toUpperCase()}</Text>
              </>
            }
            onPress={props.colorPicker.open}
            accessibilityLabel={colorA11y}
          />
        </ListGroup>
      </View>
    );
  }

  return (
    <View
      className={`flex-1 ${IS_ANDROID ? "bg-surface" : "bg-background rounded-t-sheet overflow-hidden"}`}
      style={{ paddingTop: topInset }}
    >
      {header}
      {/* Android는 화면 끝까지 그리므로(edge-to-edge) 키보드만큼 아래를 비움. iOS는 스크롤 인셋으로 처리 */}
      <KeyboardAvoidingView className="flex-1" behavior={IS_ANDROID ? "padding" : undefined}>
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ paddingTop: 4, paddingBottom: bottomPadding }}
        >
          {props.showAiBanner ? <AiBanner text={t("addForm.aiBanner")} /> : null}
          {body}
        </ScrollView>
      </KeyboardAvoidingView>

      <ColorPicker
        visible={props.colorPicker.visible}
        selected={form.color}
        onSelect={props.colorPicker.onSelect}
        onClose={props.colorPicker.close}
      />
    </View>
  );
}
