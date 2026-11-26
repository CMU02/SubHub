// 가로 단일 선택 (DESIGN.md Components → Selection)
// - iOS: 기본 세그먼트 모양. ios-fill-tertiary 트랙(44 줄 안의 36, tile 모서리, 4 안쪽) 위로
//   segmented-thumb 손잡이(thumb 모서리, OS가 그리는 옅은 그림자)가 미끄러짐. 선택 라벨 Footnote Strong ink, 나머지 Footnote Medium ink-2.
//   HeroUI Tabs(primary)의 움직이는 표시기를 손잡이로 씀
// - Android: M3 segmented buttons. 48 줄 안의 40 알약, 1px field-outline, 선택 칸은 brand-container + 체크, Callout

import { Tabs } from "heroui-native";
import { Check } from "lucide-react-native";
import { Platform, Pressable, Text, View } from "react-native";
import { useTokenColors } from "./useTokenColors";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  /** 무엇을 고르는지 ("결제 주기"). 각 칸을 "결제 주기, 매월"로 읽어 줌 */
  groupLabel?: string;
}

const optionA11y = (label: string, groupLabel?: string) =>
  groupLabel ? `${groupLabel}, ${label}` : label;

// iOS 세그먼트 손잡이 그림자 (DESIGN.md Shadow Vocabulary → iOS native control shadow)
const IOS_THUMB_SHADOW = {
  shadowColor: "#000000",
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.12,
  shadowRadius: 8,
} as const;

function IosSegmented<T extends string>({
  options,
  value,
  onChange,
  className = "",
  groupLabel,
}: SegmentedProps<T>) {
  return (
    <View className={`h-11 justify-center ${className}`}>
      <Tabs
        value={value}
        onValueChange={(v) => onChange(v as T)}
        variant="primary"
        className="gap-0"
      >
        <Tabs.List
          background={null}
          className="self-stretch h-9 p-1 gap-0 rounded-tile bg-ios-fill-tertiary"
        >
          <Tabs.Indicator className="rounded-thumb bg-segmented-thumb" style={IOS_THUMB_SHADOW} />
          {options.map((option) => (
            <Tabs.Trigger
              key={option.value}
              value={option.value}
              className="flex-1 h-full px-2 py-0"
              accessibilityLabel={optionA11y(option.label, groupLabel)}
            >
              {({ isSelected }) => (
                <Tabs.Label
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.3}
                  className={
                    isSelected ? "type-footnote-strong text-ink" : "type-footnote-medium text-ink-2"
                  }
                >
                  {option.label}
                </Tabs.Label>
              )}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs>
    </View>
  );
}

function AndroidSegmented<T extends string>({
  options,
  value,
  onChange,
  className = "",
  groupLabel,
}: SegmentedProps<T>) {
  const { onBrandContainer, ripple } = useTokenColors();
  return (
    <View className={`h-12 justify-center ${className}`}>
      <View
        className="h-10 flex-row rounded-circle border border-field-outline overflow-hidden"
        accessibilityRole="tablist"
      >
        {options.map((option, i) => {
          const selected = option.value === value;
          // 채움은 바깥 View에 둠: android_ripple을 쓴 Pressable은 테마가 바뀌어도 배경색이 갱신되지 않음
          return (
            <View
              key={option.value}
              className={`flex-1 ${selected ? "bg-brand-container" : "bg-transparent"} ${
                i > 0 ? "border-l border-field-outline" : ""
              }`}
            >
              <Pressable
                onPress={() => onChange(option.value)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={optionA11y(option.label, groupLabel)}
                android_ripple={{ color: ripple }}
                className="flex-1 flex-row items-center justify-center gap-2 px-3"
              >
                {selected ? <Check size={18} strokeWidth={2.25} color={onBrandContainer} /> : null}
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.3}
                  className={
                    selected ? "type-callout text-on-brand-container" : "type-callout text-ink"
                  }
                >
                  {option.label}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function Segmented<T extends string>(props: SegmentedProps<T>) {
  return Platform.OS === "android" ? <AndroidSegmented {...props} /> : <IosSegmented {...props} />;
}
