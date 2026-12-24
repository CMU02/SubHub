// 분석의 비율 막대 (DESIGN.md "Analytics Shares")
// - 막대 하나 = 구독(또는 카테고리) 하나, 높이 = 한 달 금액. 제목이 말하는 상위 n개만 민트, 나머지는 회색
// - 아래 줄이 상위 묶음과 나머지를 가르고 각각의 금액을 보여 줌
// - 화면을 처음 열 때 왼쪽부터 자라고, 구독별 ↔ 카테고리별을 바꾸면 지금 높이에서 새 높이로 바뀜
// - 아래 목록이 같은 내용을 한 줄씩 읽으므로 스크린 리더에는 묶음 금액 한 문장만 읽힘
import { type ReactNode, useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { EASE, MOTION } from "../constants/motion";
import { useReduceMotion } from "../hooks/useReduceMotion";

const BAR_MAX = 150;
const BAR_MIN = 6;
const GAP = 8;
/** 항목이 두세 개뿐일 때 막대가 너무 넓어지지 않게 하는 폭 */
const BAR_WIDTH_MAX = 96;
/** 비율 글자(16)와 막대 사이 4 */
const LABEL = 20;

export interface ShareChartBar {
  key: string;
  ratio: number;
  leading: boolean;
  /** "35%" */
  label: string;
  /** 막대 아래 28 타일 */
  tile: ReactNode;
}

interface ShareChartProps {
  bars: ShareChartBar[];
  leadingAmount: string;
  /** 상위 묶음이 전부면 null */
  restAmount: string | null;
  /** false인 동안 막대가 바닥에 있음. true가 되면 자람 */
  opened: boolean;
  accessibilityLabel: string;
}

export default function ShareChart({
  bars,
  leadingAmount,
  restAmount,
  opened,
  accessibilityLabel,
}: ShareChartProps) {
  const leadingCount = bars.filter((b) => b.leading).length;
  const restCount = bars.length - leadingCount;
  const hasRest = restAmount != null && restCount > 0;
  // 막대 하나 폭에는 금액이 들어가지 않으므로, 그때는 두 금액을 카드 양 끝에 둠
  const narrow = hasRest && bars.length > 3 && Math.min(leadingCount, restCount) === 1;
  // 막대·타일·줄이 같은 폭을 나눠 가져야 왼쪽 끝이 맞으므로 막대가 아니라 전체 폭을 제한
  const maxWidth = bars.length * BAR_WIDTH_MAX + (bars.length - 1) * GAP;
  return (
    <View
      className="mx-4 mt-3 px-4 pt-4 pb-3 rounded-panel bg-surface"
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <View className="flex-row gap-2 items-end" style={{ height: BAR_MAX + LABEL, maxWidth }}>
        {/* 자리마다 막대가 남아 있어야 보기를 바꿀 때 이전 높이에서 이어짐 → 키는 순서 */}
        {bars.map((bar, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 위 설명대로 자리가 곧 막대
          <Bar key={i} bar={bar} index={i} opened={opened} />
        ))}
      </View>
      <View className="flex-row gap-2 mt-3" style={{ maxWidth }}>
        {bars.map((bar) => (
          <View key={bar.key} className="flex-1 items-center">
            {bar.tile}
          </View>
        ))}
      </View>
      <View className="flex-row gap-2 mt-2.5" style={{ maxWidth }}>
        <GroupLine count={leadingCount} leading opened={opened} />
        {hasRest ? <GroupLine count={restCount} leading={false} opened={opened} /> : null}
      </View>
      <View className="flex-row justify-between gap-2 mt-1.5" style={narrow ? null : { maxWidth }}>
        <View style={narrow ? SHRINK : groupFlex(leadingCount)}>
          <GroupAmount amount={leadingAmount} leading />
        </View>
        {hasRest ? (
          <View style={narrow ? SHRINK : groupFlex(restCount)}>
            <GroupAmount amount={restAmount} leading={false} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

function Bar({ bar, index, opened }: { bar: ShareChartBar; index: number; opened: boolean }) {
  const reduceMotion = useReduceMotion();
  const height = useSharedValue<number>(BAR_MIN);
  const label = useSharedValue(0);
  const target = opened ? Math.max(BAR_MIN, BAR_MAX * bar.ratio) : BAR_MIN;
  useEffect(() => {
    const move = (to: number) =>
      reduceMotion
        ? to
        : withDelay(
            index * MOTION.stagger,
            withTiming(to, { duration: MOTION.block, easing: EASE }),
          );
    height.set(move(target));
    label.set(move(opened ? 1 : 0));
  }, [target, opened, index, height, label, reduceMotion]);
  const barStyle = useAnimatedStyle(() => ({ height: height.get() }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: label.get() }));
  return (
    <View className="flex-1 items-center">
      <Animated.View style={labelStyle} className="mb-1">
        <Text
          className={`type-caption-strong ${bar.leading ? "text-ink" : "text-ink-2"}`}
          numberOfLines={1}
          allowFontScaling={false}
        >
          {bar.label}
        </Text>
      </Animated.View>
      <Animated.View
        style={barStyle}
        className={`w-full rounded-tile ${bar.leading ? "bg-brand" : "bg-control-fill"}`}
      />
    </View>
  );
}

/** 막대 n개와 그 사이 간격만큼의 폭: 남는 폭을 개수로 나누고 간격은 basis로 더함 */
const groupFlex = (count: number) => ({
  flexGrow: count,
  flexShrink: 1,
  flexBasis: (count - 1) * GAP,
  minWidth: 0,
});
const SHRINK = { flexShrink: 1 };

/** 막대 여러 개 폭의 4pt 줄 */
function GroupLine({
  count,
  leading,
  opened,
}: {
  count: number;
  leading: boolean;
  opened: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const width = useSharedValue(0);
  useEffect(() => {
    const to = opened ? 100 : 0;
    width.set(reduceMotion ? to : withTiming(to, { duration: MOTION.block, easing: EASE }));
  }, [opened, width, reduceMotion]);
  const line = useAnimatedStyle(() => ({ width: `${width.get()}%` }));
  return (
    <View style={groupFlex(count)}>
      <Animated.View
        style={line}
        className={`h-1 rounded-full ${leading ? "bg-brand" : "bg-control-fill"}`}
      />
    </View>
  );
}

function GroupAmount({ amount, leading }: { amount: string; leading: boolean }) {
  return (
    <Text
      className={leading ? "type-callout-strong text-ink" : "type-callout text-ink-2"}
      numberOfLines={1}
      adjustsFontSizeToFit
      maxFontSizeMultiplier={1.3}
    >
      {amount}
    </Text>
  );
}
