// 분석 빈 상태: 앞으로 채워질 막대 자리와 주 버튼 "구독 추가하기". 제목은 화면 머리가 말함
import { Text, View } from "react-native";
import Button from "./Button";

const GHOST = [72, 48, 36, 24, 14];

interface AnalyticsEmptyCardProps {
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
}

export default function AnalyticsEmptyCard({
  subtitle,
  actionLabel,
  onAction,
}: AnalyticsEmptyCardProps) {
  return (
    <View className="mx-4 p-4 rounded-panel bg-surface">
      <View
        className="flex-row items-end gap-2"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {GHOST.map((height) => (
          <View key={height} className="flex-1 rounded-tile bg-control-fill" style={{ height }} />
        ))}
      </View>
      <Text className="type-callout text-ink-2 mt-4 mb-4">{subtitle}</Text>
      <Button label={actionLabel} onPress={onAction} />
    </View>
  );
}
