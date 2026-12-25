// 아이콘 판의 페이지 점 (DESIGN.md "Icon Grid" → Page dots). 하단 탭 바로 위 가운데에 고정
// 넘기는 만큼 지금 페이지의 점이 길어짐. 스크롤한 아이콘 위에서도 보이도록 바탕색 알약에 담음
import { Platform, View } from "react-native";
import Animated, { type SharedValue, useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "../hooks/useTranslation";
import { ANDROID_NAV_BAR, IOS_TAB_BAR_HEIGHT, iosTabBarBottom } from "../navigations/tabBarInset";

/** 탭 바 위로 띄우는 거리 */
const GAP = 8;
/** 점을 담은 알약의 높이와 그 위 여백 */
const PILL = 20;
const CLEARANCE = 4;

/** 화면 아래에서 탭 바 위까지 */
function useTabBarTop(): number {
  const insets = useSafeAreaInsets();
  return Platform.OS === "ios"
    ? iosTabBarBottom(insets.bottom) + IOS_TAB_BAR_HEIGHT
    : insets.bottom + ANDROID_NAV_BAR;
}

/** 화면 아래에서 페이지 점 위까지. 접힌 판은 여기까지 참 */
export const usePageDotsTop = (): number => useTabBarTop() + GAP + PILL + CLEARANCE;

interface PageDotsProps {
  count: number;
  page: number;
  /** 옆으로 넘긴 거리 */
  x: SharedValue<number>;
  pageWidth: number;
  /** 스크린 리더에서 위아래로 쓸어 넘김 */
  onStep: (step: 1 | -1) => void;
}

export default function PageDots({ count, page, x, pageWidth, onStep }: PageDotsProps) {
  const { t } = useTranslation();
  const tabTop = useTabBarTop();
  if (count < 2) return null;
  return (
    <View
      className="absolute self-center flex-row gap-1.5 rounded-full bg-background/85 px-2 py-1.5"
      style={{ bottom: tabTop + GAP }}
      pointerEvents="none"
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={t("home.blocks.a11yPage", {
        page: String(page + 1),
        count: String(count),
      })}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => onStep(e.nativeEvent.actionName === "increment" ? 1 : -1)}
    >
      {Array.from({ length: count }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 페이지 번호가 곧 점의 정체
        <Dot key={i} index={i} x={x} pageWidth={pageWidth} />
      ))}
    </View>
  );
}

function Dot({
  index,
  x,
  pageWidth,
}: {
  index: number;
  x: SharedValue<number>;
  pageWidth: number;
}) {
  const style = useAnimatedStyle(() => {
    const near = Math.max(0, 1 - Math.abs(x.get() / pageWidth - index));
    return { width: 8 + near * 12, opacity: 0.25 + near * 0.75 };
  });
  return <Animated.View className="h-2 rounded-full bg-ink" style={style} />;
}
