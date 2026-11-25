// 구독 상세 v2 (DESIGN.md Route Map → Detail mini route, Lists, Inputs, Buttons, Overlays)
// 보기: 내비게이션(iOS 유리 버튼 / Android 앱 바) → 머리 카드(타일·이름·금액·다음 결제·작은 노선)
//       → 결제 정보(결제 주기·결제일·결제 수단·통화) → 기본 정보(카테고리·포인트 색상) → 구독 삭제
// 수정: 기본 정보(서비스 이름·카테고리) → 요금 정보(통화·요금) → 결제 정보(결제 주기·결제일·결제 수단) → 디자인(아이콘·포인트 색상)
//       iOS는 inset-grouped FormRow, Android는 M3 outlined 필드와 노출형 드롭다운

import { Pencil } from "lucide-react-native";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "../../components/Button";
import ColorPicker, { useColorName } from "../../components/ColorPicker";
import ConfirmDialog from "../../components/ConfirmDialog";
import { FormNavRow, FormTextRow } from "../../components/FormRow";
import FormSelect from "../../components/FormSelect";
import IconTile, { useIconName } from "../../components/IconTile";
import { DestructiveRow, InfoRow } from "../../components/InfoRow";
import ListGroup from "../../components/ListGroup";
import MiniRoute from "../../components/MiniRoute";
import NavBar from "../../components/NavBar";
import NavListItem from "../../components/NavListItem";
import { OutlinedTextField } from "../../components/OutlinedField";
import type { SelectMenuOption } from "../../components/SelectMenu";
import TopAppBar from "../../components/TopAppBar";
import { useTokenColors } from "../../components/useTokenColors";
import type { SubscriptionBillingCycle } from "../../domain/billing";
import {
  daysBetween,
  getNextPaymentDate,
  normalizeBillingCycle,
  type Weekday,
} from "../../domain/billing";
import {
  convertMoney,
  currencyDecimals,
  currencySymbol,
  type DisplayCurrency,
  formatMoney,
} from "../../domain/money";
import { ROUTE_WINDOW_DAYS } from "../../domain/route";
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
  spokenMoney,
} from "../../utils/subscriptionLabels";
import {
  BILLING_CYCLE_VALUES,
  CATEGORY_VALUES,
  CURRENCY_VALUES,
  PAYMENT_METHOD_VALUES,
} from "../../utils/subscriptionOptions";
import { type TemplatePart, templateParts } from "../../utils/templateParts";
import type { DetailData } from "./useSubscriptionDetail";

const IS_ANDROID = Platform.OS === "android";

export type DetailMenuKey = "category" | "currency" | "cycle" | "weekday" | "paymentMethod";

type T = (key: string, params?: Record<string, string>) => string;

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

// ---------- 표시 문구 ----------

/** "12월 5일" (올해) / "2027년 3월 2일" (다른 해) */
const dateLabel = (date: Date, today: Date, t: T): string => {
  const params = {
    year: String(date.getFullYear()),
    month: String(date.getMonth() + 1),
    monthShort: t("upcomingPayments.monthShort").split(",")[date.getMonth()] ?? "",
    day: String(date.getDate()),
  };
  return t(
    date.getFullYear() === today.getFullYear() ? "detail.dateShort" : "detail.dateLong",
    params,
  );
};

/** 금액 접근성 문장: "13,500원" / "20.00달러, 약 29,000원" (환산은 표시 통화) */
const amountA11y = (
  price: number,
  currency: string,
  converted: { amount: number; currency: DisplayCurrency } | null,
  t: T,
): string => {
  const main = spokenMoney(price, currency, t);
  return converted != null
    ? `${main}, ${t("detail.a11y.converted", { amount: spokenMoney(converted.amount, converted.currency, t) })}`
    : main;
};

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

/** 문장 조각 중 하나만 countdown-ink로 */
function CountdownLine({ parts, accent }: { parts: TemplatePart[]; accent: string }) {
  return (
    <Text className="type-callout text-ink-2">
      {parts.map((part, i) =>
        part.param === accent ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: 번역 문구를 나눈 조각이라 순서가 고정
          <Text key={i} className="type-callout text-countdown-ink">
            {part.text}
          </Text>
        ) : (
          part.text
        ),
      )}
    </Text>
  );
}

// ---------- 머리 카드 ----------

function HeaderCard({
  sub,
  today,
  rates,
  display,
}: {
  sub: Subscription;
  today: Date;
  rates: DetailData["rates"];
  display: DisplayCurrency;
}) {
  const { t } = useTranslation();
  const currency = (sub.currency || "KRW").toUpperCase();
  // 원래 통화가 표시 통화와 다를 때만 환산 줄 (환율이 없으면 숨김)
  const convertedAmount =
    currency === display ? null : convertMoney(sub.price, currency, display, rates);
  const amount = formatMoney(sub.price, currency);
  const category = categoryLabel(sub.category, t);
  const cycle = normalizeBillingCycle(sub.billingCycle);
  // 매년은 다음 결제 날짜에 달·일이 다 들어가므로 앞쪽은 "매년"만
  const when = cycle === "yearly" ? t("addSubscription.cycles.yearly") : billingWhenLabel(sub, t);
  const next = getNextPaymentDate(sub, today);
  const days = next ? daysBetween(today, next) : null;
  const date = next ? dateLabel(next, today, t) : "";
  const dday = days != null ? t("home.route.dDay", { days: String(days) }) : "";

  const line =
    days == null
      ? null
      : days === 0
        ? {
            parts: templateParts(t("detail.whenToday"), {
              when,
              today: t("home.route.todayPayment"),
            }),
            accent: "today",
          }
        : { parts: templateParts(t("detail.whenNext"), { when, date, dday }), accent: "dday" };

  return (
    <View className="mx-4 rounded-panel bg-surface p-4">
      <View
        className="flex-row items-center gap-3"
        accessible
        accessibilityLabel={t("detail.a11y.header", {
          name: sub.serviceName,
          category: category || t("detail.notSet"),
          amount: amountA11y(
            sub.price,
            currency,
            convertedAmount != null ? { amount: convertedAmount, currency: display } : null,
            t,
          ),
        })}
      >
        <IconTile size="lg" color={sub.color} icon={sub.icon} />
        <View className="flex-1 min-w-0 self-start pt-2">
          {/* 한글 이름은 어절 단위로 줄바꿈 ("샐러드 / 정기배송") */}
          <Text
            className="type-headline text-ink"
            numberOfLines={2}
            lineBreakStrategyIOS="hangul-word"
          >
            {sub.serviceName}
          </Text>
          {category ? <Text className="type-footnote text-ink-2">{category}</Text> : null}
        </View>
        <View className="items-end shrink-0">
          <Text className="type-title text-ink text-right" maxFontSizeMultiplier={1.2}>
            {amount}
          </Text>
          {convertedAmount != null ? (
            <Text className="type-footnote text-ink-2 text-right">
              {t("home.list.converted", { amount: formatMoney(convertedAmount, display) })}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="mt-3.5">
        {line ? (
          <CountdownLine parts={line.parts} accent={line.accent} />
        ) : (
          <Text className="type-callout text-ink-2">{when}</Text>
        )}
      </View>

      {days != null && next ? (
        <View className="mt-4">
          <MiniRoute
            days={days}
            color={sub.color || "#8E8E93"}
            todayLabel={t("home.route.today")}
            dateLabel={date}
            endLabel={t("home.route.scaleDay", { days: String(ROUTE_WINDOW_DAYS) })}
            beyond={
              days > ROUTE_WINDOW_DAYS
                ? templateParts(t("detail.beyond"), { dday, date })
                : undefined
            }
            accessibilityLabel={
              days === 0
                ? t("detail.a11y.routeToday")
                : t("detail.a11y.routeNext", { date, days: String(days) })
            }
          />
        </View>
      ) : null}
    </View>
  );
}

// ---------- 보기 ----------

function ViewBody({
  data,
  subscription: sub,
  onDelete,
}: {
  data: DetailData;
  subscription: Subscription;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const currency = (sub.currency || "KRW").toUpperCase();
  const cycle = normalizeBillingCycle(sub.billingCycle);
  const notSet = t("detail.notSet");
  const when = billingWhenLabel(sub, t);
  const hasDay = cycle === "weekly" || !!sub.paymentDate;
  return (
    <>
      <HeaderCard sub={sub} today={data.today} rates={data.rates} display={data.display} />

      <GroupTitle title={t("addSubscription.paymentInfo")} first />
      <ListGroup separatorInset="text">
        <InfoRow
          label={t("addSubscription.paymentCycle")}
          value={t(`addSubscription.cycles.${cycle}`)}
        />
        <InfoRow label={t("detail.paymentDay")} value={hasDay ? when : notSet} />
        <InfoRow
          label={t("addSubscription.paymentMethod")}
          value={methodLabel(sub.paymentMethod, t) || notSet}
        />
        <InfoRow
          label={t("addSubscription.currency")}
          value={currencyLabel(currency, t)}
          note={fxNoteFor(currency, data.display, data.rates, t)}
        />
      </ListGroup>

      <GroupTitle title={t("addSubscription.basicInfo")} />
      <ListGroup separatorInset="text">
        <InfoRow
          label={t("addSubscription.category")}
          value={categoryLabel(sub.category, t) || notSet}
        />
        <InfoRow
          label={t("design.pointColor")}
          swatch={sub.color || "#8E8E93"}
          accessibilityLabel={`${t("design.pointColor")}, ${t("detail.a11y.colorValue", { hex: sub.color || "#8E8E93" })}`}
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
              <ViewBody data={data} subscription={data.subscription} onDelete={props.onDelete} />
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
