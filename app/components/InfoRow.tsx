// 상세 정보 행 (DESIGN.md Lists → ListRow iOS "Value" / ListItem Android "Default", "Destructive")
// - iOS: 52 높이 한 줄. 왼쪽 라벨(Body ink, 선택적 부제 Footnote ink-3), 오른쪽 값(Body ink-2) 또는 색 견본
// - Android: 56 이상. 라벨(Body ink) 아래 보조 줄(Footnote ink-2). 색 견본은 끝에 둠
// - 위험 행: 라벨만 danger ("구독 삭제")
import { Platform, Pressable, Text, View } from "react-native";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

interface InfoRowProps {
  label: string;
  value?: string;
  /** 라벨 아래 작은 안내 ("환율 1,450원/$ 기준") */
  note?: string;
  /** 값 대신 보여 줄 구독 색 견본 */
  swatch?: string;
  accessibilityLabel?: string;
}

function Swatch({ color }: { color: string }) {
  // 구독 색은 사용자 데이터라 인라인 style로 칠함 (밝은 색도 보이도록 ink-3 테두리를 얇게 두름)
  return (
    <View
      className="size-4 rounded-full border border-ink-3/30"
      style={{ backgroundColor: color }}
    />
  );
}

export function InfoRow({ label, value, note, swatch, accessibilityLabel }: InfoRowProps) {
  const a11y = accessibilityLabel ?? [label, value, note].filter(Boolean).join(", ");
  if (IS_ANDROID) {
    return (
      <View
        accessible
        accessibilityLabel={a11y}
        className="min-h-14 flex-row items-center gap-4 px-4 py-2"
      >
        <View className="flex-1">
          <Text className="type-body text-ink">{label}</Text>
          {value ? <Text className="type-footnote text-ink-2">{value}</Text> : null}
          {note ? <Text className="type-footnote text-ink-3">{note}</Text> : null}
        </View>
        {swatch ? <Swatch color={swatch} /> : null}
      </View>
    );
  }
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
      {swatch ? (
        <Swatch color={swatch} />
      ) : (
        <Text className="type-body text-ink-2 text-right shrink" numberOfLines={2}>
          {value}
        </Text>
      )}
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
