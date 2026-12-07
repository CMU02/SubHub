// 인기 서비스 확인 시트 (Figma A4): 고른 서비스의 요금제와 매월 결제일만 확인하고 바로 추가
// - iOS: sheet-grouped 바탕. 머리(가운데 제목 + 닫기 원) → "요금제" 묶음(이름 · 오른쪽 가격 · 고른 행 brand-ink 체크)
//   → "매월 결제일" 폼 행 묶음 + 힌트 → [추가하기] Primary, [더 고치기] 글자 버튼
// - Android: M3 바텀 시트. 끌개 + 왼쪽 제목 → 요금제 라디오 행(앞쪽 라디오 · 이름 · 오른쪽 가격)
//   → 외곽선 결제일 칸(아래 힌트) → 버튼
// - 결제일은 숫자 키패드. 키보드가 올라오면 시트가 키보드 위로 올라감 (Sheet의 KeyboardAvoidingView)
//   요금제가 많아 화면을 넘으면 머리·결제일·버튼은 그대로 두고 요금제 목록만 줄어들어 스크롤됨 (SheetScrollView).
//   요금제를 누르거나 목록을 끌면 키보드가 내려감 (숫자 키패드에는 닫는 키가 없음)
// - 저장 중에는 [추가하기]·[더 고치기]를 쓸 수 없고, 바깥·끌어 내리기로 닫히지 않음 (두 번 눌러도 하나만 생김)
// 가격은 표 숫자(Paperlogy 숫자는 폭이 같음)로 오른쪽 정렬

import { Check } from "lucide-react-native";
import { Keyboard, Platform, Pressable, Text, View } from "react-native";
import { useTranslation } from "../hooks/useTranslation";
import Button from "./Button";
import { FormTextRow } from "./FormRow";
import ListGroup from "./ListGroup";
import { Radio } from "./ListRow";
import { OutlinedTextField } from "./OutlinedField";
import SectionHeader from "./SectionHeader";
import Sheet, { SheetHeader, SheetScrollView } from "./Sheet";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

/** 요금제 한 행 */
export interface PresetConfirmPlan {
  id: string;
  name: string;
  /** "₩13,500", "$20.00" */
  priceLabel: string;
}

export interface PresetConfirmSheetProps {
  visible: boolean;
  /** 서비스 이름 */
  title: string;
  plans: PresetConfirmPlan[];
  selectedPlanId: string;
  onSelectPlan: (id: string) => void;
  /** 매월 결제일 입력 (sanitizeDayInput을 거친 값) */
  day: string;
  onChangeDay: (t: string) => void;
  /** [추가하기]를 누른 뒤의 결제일 오류 문구 */
  dayError?: string;
  /** 저장 중(또는 저장을 마치고 닫히는 중)이면 버튼을 쓸 수 없음 */
  saving: boolean;
  onAdd: () => void;
  onEdit: () => void;
  onClose: () => void;
  /** 시트가 완전히 내려간 뒤 (다음 화면으로 넘어가는 시점) */
  onClosed: () => void;
}

function PlanRow({
  plan,
  selected,
  groupLabel,
  onPress,
}: {
  plan: PresetConfirmPlan;
  selected: boolean;
  groupLabel: string;
  onPress: () => void;
}) {
  const { brandInk, ripple } = useTokenColors();
  const a11y = [groupLabel, plan.name, plan.priceLabel].filter(Boolean).join(", ");
  const price = plan.priceLabel ? (
    <Text className="type-body text-ink-2 text-right" numberOfLines={1}>
      {plan.priceLabel}
    </Text>
  ) : null;
  if (IS_ANDROID) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={a11y}
        android_ripple={{ color: ripple }}
        className="min-h-14 flex-row items-center gap-4 px-6 py-2"
      >
        {/* 라디오는 40 칸 가운데 (M3 목록 앞쪽 요소) */}
        <View className="w-10 items-center">
          <Radio selected={selected} />
        </View>
        <Text className="type-body text-ink flex-1" numberOfLines={1}>
          {plan.name}
        </Text>
        {price}
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={a11y}
      className="min-h-[52px] flex-row items-center gap-2 px-4 py-2.5 active:bg-surface-2"
    >
      <Text className="type-body text-ink flex-1" numberOfLines={1}>
        {plan.name}
      </Text>
      {price}
      <View className="w-5 items-end">
        {selected ? <Check size={20} strokeWidth={2.25} color={brandInk} /> : null}
      </View>
    </Pressable>
  );
}

/** [더 고치기]: 글자 버튼 (brand-ink). 쓸 수 없으면 ink-3 */
function EditButton({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const { ripple } = useTokenColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      android_ripple={{ color: ripple }}
      className="h-12 rounded-panel items-center justify-center overflow-hidden active:opacity-60"
    >
      <Text className={`type-body-strong ${disabled ? "text-ink-3" : "text-brand-ink"}`}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function PresetConfirmSheet({
  visible,
  title,
  plans,
  selectedPlanId,
  onSelectPlan,
  day,
  onChangeDay,
  dayError,
  saving,
  onAdd,
  onEdit,
  onClose,
  onClosed,
}: PresetConfirmSheetProps) {
  const { t } = useTranslation();
  const plansLabel = t("presetConfirm.plans");
  const dayLabel = t("presetConfirm.paymentDay");
  const hint = t("presetConfirm.paymentDayHint");
  const daySuffix = t("addForm.daySuffix");

  const rows = plans.map((plan) => (
    <PlanRow
      key={plan.id}
      plan={plan}
      selected={plan.id === selectedPlanId}
      groupLabel={plansLabel}
      onPress={() => {
        Keyboard.dismiss();
        onSelectPlan(plan.id);
      }}
    />
  ));

  // 추가 폼의 결제일 칸과 같은 입력 방식
  const dayField = {
    label: dayLabel,
    value: day,
    onChangeText: onChangeDay,
    placeholder: t("detail.dayPlaceholder"),
    keyboardType: "number-pad" as const,
    maxLength: 2,
    // 두 자리뿐이라 들어가면 전체 선택: 새로 친 값으로 바로 바뀜
    selectTextOnFocus: true,
    suffix: daySuffix || undefined,
    error: dayError,
    errorA11y: dayError ? t("detail.a11y.error", { message: dayError }) : undefined,
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onClosed={onClosed}
      // 저장 중에는 끌어 내려도 닫지 않고 제자리로 돌아옴 (저장이 실패하면 시트를 그대로 다시 씀)
      dismissible={!saving}
      accessibilityLabel={title}
    >
      <SheetHeader title={title} onClose={onClose} closeLabel={t("common.close")} />

      <SheetScrollView>
        {IS_ANDROID ? (
          <View>
            <Text
              className="type-callout-strong text-ink-2 px-6 pt-1 pb-1"
              accessibilityRole="header"
            >
              {plansLabel}
            </Text>
            {rows}
          </View>
        ) : (
          <View>
            <SectionHeader title={plansLabel} />
            <ListGroup separatorInset="text">{rows}</ListGroup>
          </View>
        )}
      </SheetScrollView>

      {IS_ANDROID ? (
        <View className="mt-5">
          <OutlinedTextField
            {...dayField}
            ground="surface-sheet"
            containerClassName="mx-6"
            supporting={<Text className="type-caption text-ink-2 px-4 mt-1">{hint}</Text>}
          />
        </View>
      ) : (
        <View className="mt-6">
          <ListGroup>
            <FormTextRow {...dayField} align="edge" />
          </ListGroup>
          <Text className="type-footnote text-ink-2 px-8 mt-2">{hint}</Text>
        </View>
      )}

      <View className={`gap-2 mt-6 mb-2 ${IS_ANDROID ? "px-6" : "px-4"}`}>
        <Button label={t("presetConfirm.add")} onPress={onAdd} disabled={saving} />
        <EditButton label={t("presetConfirm.edit")} disabled={saving} onPress={onEdit} />
      </View>
    </Sheet>
  );
}
