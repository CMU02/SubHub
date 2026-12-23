// iOS 홈 상단 줄: "11월 구독료 · 6개" (Headline ink-2). 추가 버튼은 하단 탭 옆에 있음(GlassTabBar).
// 큰 제목 대신 바로 아래 합계 숫자가 화면의 제목 역할을 함
import { Text, View } from "react-native";

interface TopRowProps {
  title: string;
  onLongPressTitle?: () => void;
}

export default function TopRow({ title, onLongPressTitle }: TopRowProps) {
  return (
    <View className="h-9 justify-center px-5">
      <Text
        className="type-headline text-ink-2"
        numberOfLines={1}
        accessibilityRole="header"
        onLongPress={onLongPressTitle}
      >
        {title}
      </Text>
    </View>
  );
}
