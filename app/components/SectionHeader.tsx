// 목록 위 섹션 머리: 왼쪽 제목(Callout Strong ink), 오른쪽 정렬 안내(Footnote ink-2).
// 누를 수 있는 것은 action뿐 (brand-ink 글자)
// 제목은 남은 폭을 다 차지하게 둠(flex-1): Android에서 테마가 바뀌어 다시 그릴 때 글자 폭만큼만 잰 제목이
// 여러 단어면 마지막 단어가 잘려 보이는 문제("AI Scan Count" → "AI Scan")를 피함
import { Pressable, Text, View } from "react-native";

interface SectionHeaderProps {
  title: string;
  note?: string;
  /** 제목이 내용보다 조용해야 하는 곳 (설정의 묶음 이름): ink-2 */
  quiet?: boolean;
  action?: { label: string; onPress: () => void };
}

export default function SectionHeader({ title, note, quiet, action }: SectionHeaderProps) {
  return (
    <View className="flex-row items-baseline justify-between gap-3 px-5 pb-2">
      <Text
        className={`type-callout-strong flex-1 ${quiet ? "text-ink-2" : "text-ink"}`}
        accessibilityRole="header"
      >
        {title}
      </Text>
      {note ? <Text className="type-footnote text-ink-2">{note}</Text> : null}
      {action ? (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          hitSlop={14}
          className="active:opacity-60"
        >
          <Text className="type-callout-strong text-brand-ink">{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
