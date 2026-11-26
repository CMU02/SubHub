// Android 목록 행 (DESIGN.md Lists → ListItem Android): 72 높이, 앞쪽 타일·견본(40 칸), 제목(Body ink) + 보조 줄(Footnote ink-2), 끝 ›
// 다른 화면이나 대화상자를 여는 행 (아이콘 선택, 포인트 색상)

import { ChevronRight } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useTokenColors } from "./useTokenColors";

interface NavListItemProps {
  leading: ReactNode;
  label: string;
  value: string;
  onPress: () => void;
  accessibilityLabel: string;
}

export default function NavListItem({
  leading,
  label,
  value,
  onPress,
  accessibilityLabel,
}: NavListItemProps) {
  const { ink2, ripple } = useTokenColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      android_ripple={{ color: ripple }}
      className="min-h-[72px] flex-row items-center gap-4 px-4 py-2"
    >
      <View className="w-10 items-center">{leading}</View>
      <View className="flex-1">
        <Text className="type-body text-ink">{label}</Text>
        <Text className="type-footnote text-ink-2" numberOfLines={1}>
          {value}
        </Text>
      </View>
      <ChevronRight size={22} color={ink2} />
    </Pressable>
  );
}
