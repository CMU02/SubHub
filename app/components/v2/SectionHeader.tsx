// 목록 위 섹션 머리: 왼쪽 제목(Callout Strong ink), 오른쪽 정렬 안내(Footnote ink-2). 조작 요소가 아님
import { Text, View } from "react-native";

interface SectionHeaderProps {
  title: string;
  note?: string;
}

export default function SectionHeader({ title, note }: SectionHeaderProps) {
  return (
    <View className="flex-row items-baseline justify-between px-5 pb-2">
      <Text className="type-callout-strong text-ink" accessibilityRole="header">
        {title}
      </Text>
      {note ? <Text className="type-footnote text-ink-2">{note}</Text> : null}
    </View>
  );
}
