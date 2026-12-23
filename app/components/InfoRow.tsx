// 상세 정보 행 (DESIGN.md Lists → ListRow iOS "Value" / ListItem Android "Default", "Destructive")
// - 두 플랫폼 모두 52 높이 한 줄. 왼쪽 라벨(Body ink, 선택적 안내 Footnote ink-3), 오른쪽 값(Body ink-2)
// - 위험 행: 라벨만 danger ("구독 삭제")
import { Pressable, Text, View } from "react-native";
import { useTokenColors } from "./useTokenColors";

interface InfoRowProps {
  label: string;
  value?: string;
  /** 라벨 아래 작은 안내 ("환율 1,450원/$ 기준") */
  note?: string;
}

export function InfoRow({ label, value, note }: InfoRowProps) {
  const a11y = [label, value, note].filter(Boolean).join(", ");
  return (
    <View
      accessible
      accessibilityLabel={a11y}
      className="min-h-[52px] flex-row items-center gap-3 px-4 py-2.5"
    >
      <View className="flex-1">
        <Text className="type-body text-ink">{label}</Text>
        {note ? <Text className="type-footnote text-ink-3">{note}</Text> : null}
      </View>
      <Text className="type-body text-ink-2 text-right shrink" numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

interface DestructiveRowProps {
  label: string;
  onPress: () => void;
  /** 누르면 무엇이 일어나는지 ("모든 구독과 설정을 지워요. 지우기 전에 한 번 더 물어봐요") */
  accessibilityHint?: string;
}

export function DestructiveRow({ label, onPress, accessibilityHint }: DestructiveRowProps) {
  const { ripple } = useTokenColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      android_ripple={{ color: ripple }}
      className="min-h-14 ios:min-h-[52px] justify-center px-4 py-2.5 ios:active:bg-surface-2"
    >
      <Text className="type-body text-danger">{label}</Text>
    </Pressable>
  );
}
