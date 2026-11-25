// iOS 큰 제목이 스크롤로 가려지면 위에 나타나는 inline 제목 (Headline 17, 가운데)
// 상태 표시줄 자리는 항상 바탕색으로 덮고, 그 아래 44pt 줄만 스크롤 위치에 따라 서서히 나타남
// (Reanimated 스타일이라 테마가 바뀌어 다시 그려져도 투명도가 처음 값으로 돌아가지 않음)
import { Text, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

interface InlineTitleBarProps {
  title: string;
  topInset: number;
  /** 화면 ScrollView의 세로 스크롤 값 */
  scrollY: SharedValue<number>;
  /** 큰 제목이 다 가려지는 스크롤 위치 (제목 위 여백 4 + 큰 제목 41, TabHeader와 맞춤) */
  collapseAt?: number;
}

export default function InlineTitleBar({
  title,
  topInset,
  scrollY,
  collapseAt = 4 + 41,
}: InlineTitleBarProps) {
  const fade = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [collapseAt - 16, collapseAt],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));
  return (
    <View className="absolute top-0 left-0 right-0" pointerEvents="none">
      <View className="bg-background" style={{ height: topInset }} />
      <Animated.View
        className="h-11 items-center justify-center bg-background border-b border-separator px-16"
        style={fade}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <Text className="type-headline text-ink" numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {title}
        </Text>
      </Animated.View>
    </View>
  );
}
