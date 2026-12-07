// 설정 목록 행 (DESIGN.md Lists → ListRow iOS / ListItem Android, Selection → List picks)
// - PushRow: 다른 화면·시트를 여는 행
//   iOS "Push": 52 한 줄, 라벨(Body ink) + 오른쪽 값(Body ink-2) + › 꺾쇠(ink-2)
//   Android "Default": 56 이상, 라벨(Body ink) 아래 값(Footnote ink-2). 꺾쇠 없음, 물결 눌림
// - ChoiceRow: 목록에서 하나 고르기 (언어)
//   iOS "Check": 선택한 행 끝에 brand-ink 체크
//   Android "Radio on/off": 앞쪽 M3 라디오(20, 선택은 brand-ink 테두리 + 안쪽 점, 아니면 ink-2 테두리)
// 화면 읽기: Push는 "라벨, 값" 버튼, Choice는 선택 상태를 함께 읽음 (iOS selected / Android radio checked)

import { Check, ChevronRight } from "lucide-react-native";
import { Platform, Pressable, Text, View } from "react-native";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

interface PushRowProps {
  label: string;
  value?: string;
  onPress: () => void;
  accessibilityHint?: string;
}

export function PushRow({ label, value, onPress, accessibilityHint }: PushRowProps) {
  const { ink2, ripple } = useTokenColors();
  const a11y = value ? `${label}, ${value}` : label;
  if (IS_ANDROID) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        accessibilityHint={accessibilityHint}
        android_ripple={{ color: ripple }}
        className="min-h-14 justify-center px-4 py-2"
      >
        <Text className="type-body text-ink">{label}</Text>
        {value ? (
          <Text className="type-footnote text-ink-2" numberOfLines={1}>
            {value}
          </Text>
        ) : null}
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityHint={accessibilityHint}
      className="min-h-[52px] flex-row items-center gap-2 px-4 py-2.5 active:bg-surface-2"
    >
      <Text className="type-body text-ink flex-1" numberOfLines={1}>
        {label}
      </Text>
      {value ? (
        <Text className="type-body text-ink-2 text-right shrink" numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      <ChevronRight size={20} strokeWidth={2} color={ink2} />
    </Pressable>
  );
}

interface ChoiceRowProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** 고르는 대상 ("언어"). "언어, 한국어"처럼 읽어 줌 */
  groupLabel?: string;
}

/** M3 라디오 (20 원, 2 테두리, 선택이면 안쪽 10 점) */
export function Radio({ selected }: { selected: boolean }) {
  return (
    <View
      className={`size-5 rounded-full border-2 items-center justify-center ${
        selected ? "border-brand-ink" : "border-ink-2"
      }`}
    >
      {selected ? <View className="size-2.5 rounded-full bg-brand-ink" /> : null}
    </View>
  );
}

export function ChoiceRow({ label, selected, onPress, groupLabel }: ChoiceRowProps) {
  const { brandInk, ripple } = useTokenColors();
  const a11y = groupLabel ? `${groupLabel}, ${label}` : label;
  if (IS_ANDROID) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={a11y}
        android_ripple={{ color: ripple }}
        className="min-h-14 flex-row items-center gap-4 px-4 py-2"
      >
        {/* 라디오는 40 칸 가운데 (M3 목록 앞쪽 요소) */}
        <View className="w-10 items-center">
          <Radio selected={selected} />
        </View>
        <Text className="type-body text-ink flex-1">{label}</Text>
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
      <Text className="type-body text-ink flex-1">{label}</Text>
      {selected ? <Check size={20} strokeWidth={2.25} color={brandInk} /> : null}
    </Pressable>
  );
}
