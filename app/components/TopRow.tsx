// iOS 홈 상단 줄: 왼쪽 캡션("11월 구독료 · 6개", Callout ink-2) + 오른쪽 44pt 추가 버튼.
// 큰 제목 대신 바로 아래 합계 숫자가 화면의 제목 역할을 함
import { Text, View } from "react-native";
import AddButton from "./AddButton";

interface TopRowProps {
  title: string;
  onAdd: () => void;
  addLabel: string;
  onLongPressTitle?: () => void;
}

export default function TopRow({ title, onAdd, addLabel, onLongPressTitle }: TopRowProps) {
  return (
    <View className="h-11 flex-row items-center justify-between pl-5 pr-4">
      <Text
        className="type-callout text-ink-2 flex-1"
        numberOfLines={1}
        accessibilityRole="header"
        onLongPress={onLongPressTitle}
      >
        {title}
      </Text>
      <AddButton onPress={onAdd} accessibilityLabel={addLabel} />
    </View>
  );
}
