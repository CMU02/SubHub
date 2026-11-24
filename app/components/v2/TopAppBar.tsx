// Android M3 small top app bar: 64dp, Title Medium ink. 홈에서는 내비게이션·액션 없이 제목만
import { Text, View } from "react-native";

interface TopAppBarProps {
  title: string;
  onLongPressTitle?: () => void;
}

export default function TopAppBar({ title, onLongPressTitle }: TopAppBarProps) {
  return (
    <View className="h-16 flex-row items-center px-4">
      <Text
        className="type-title-medium text-ink flex-1"
        numberOfLines={1}
        accessibilityRole="header"
        onLongPress={onLongPressTitle}
      >
        {title}
      </Text>
    </View>
  );
}
