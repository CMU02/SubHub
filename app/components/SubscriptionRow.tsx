// 구독 행 (DESIGN.md "Subscription Row"): 64 높이, 36 타일 + 12 간격,
// 이름(Body Strong) 위 / 상세(Footnote ink-2) 아래, 오른쪽 정렬 금액 열(외화면 "≈ ₩29,000" 한 줄 더).
// 요금이 바뀐 구독은 이름 뒤에 changed-ink 점과 "요금 변경"
import { Pressable, Text, View } from "react-native";
import IconTile from "./IconTile";

interface SubscriptionRowProps {
  name: string;
  detail?: string;
  amount: string;
  converted?: string;
  color?: string;
  icon?: string;
  changedLabel?: string;
  onPress: () => void;
  accessibilityLabel: string;
}

export default function SubscriptionRow({
  name,
  detail,
  amount,
  converted,
  color,
  icon,
  changedLabel,
  onPress,
  accessibilityLabel,
}: SubscriptionRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="min-h-16 flex-row items-center gap-3 px-4 py-2 bg-surface active:bg-surface-2"
    >
      <IconTile color={color} icon={icon} />
      <View className="flex-1 min-w-0">
        <View className="flex-row items-center gap-1.5">
          <Text className="type-body-strong text-ink shrink" numberOfLines={1}>
            {name}
          </Text>
          {changedLabel ? (
            <View className="flex-row items-center gap-1">
              <View className="size-1.5 rounded-full bg-changed-ink" />
              <Text className="type-caption-strong text-changed-ink">{changedLabel}</Text>
            </View>
          ) : null}
        </View>
        {detail ? (
          <Text className="type-footnote text-ink-2" numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
      </View>
      <View className="items-end">
        <Text className="type-body-strong text-ink text-right">{amount}</Text>
        {converted ? (
          <Text className="type-footnote text-ink-2 text-right">{converted}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}
