// 아이콘 판의 칸 하나 = 구독 하나 (DESIGN.md "Icon Grid")
// 구독 색 타일 + 이름 + 요금. 7일 안의 결제에는 D-n. 바뀐 요금은 점과 색으로 표시하고 펼치면 글로 보여 줌
import { boardColor } from "@subhub/shared";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { EASE, MOTION } from "../constants/motion";
import type { HomeRow } from "../domain/home";
import { GRID, isSoon } from "../domain/homeGrid";
import { formatMoney } from "../domain/money";
import { FALLBACK_TILE_COLOR } from "../domain/tileGlyph";
import { useReduceMotion } from "../hooks/useReduceMotion";
import { useTranslation } from "../hooks/useTranslation";
import { subscriptionA11y } from "../utils/gridLabels";
import SubscriptionGlyph from "./SubscriptionGlyph";
import { useTokenColors } from "./useTokenColors";

const TEXT = { maxFontSizeMultiplier: 1.3, numberOfLines: 1 } as const;

interface GridCellProps {
  row: HomeRow;
  /** 처음 나타나는 차례 */
  order: number;
  open: boolean;
  onPress: () => void;
}

export default function GridCell({ row, order, open, onPress }: GridCellProps) {
  const { t } = useTranslation();
  const { onLightTile, onSub } = useTokenColors();
  const reduceMotion = useReduceMotion();
  const sub = row.subscription;
  const { background, text } = boardColor(sub.color || FALLBACK_TILE_COLOR);

  const shown = useSharedValue(reduceMotion ? 1 : 0);
  const press = useSharedValue(0);
  const opened = useSharedValue(open ? 1 : 0);
  // 나타나는 움직임은 처음 한 번만. 순서가 나중에 바뀌어도 다시 하지 않음
  // biome-ignore lint/correctness/useExhaustiveDependencies: order는 처음 값만 씀
  useEffect(() => {
    shown.set(
      reduceMotion
        ? 1
        : withDelay(
            order * MOTION.stagger,
            withTiming(1, { duration: MOTION.block, easing: EASE }),
          ),
    );
  }, [reduceMotion, shown]);
  useEffect(() => {
    opened.set(withTiming(open ? 1 : 0, { duration: reduceMotion ? 0 : MOTION.tab, easing: EASE }));
  }, [open, reduceMotion, opened]);

  const enter = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ scale: interpolate(shown.get(), [0, 1], [0.86, 1]) }],
  }));
  // 펼친 구독은 아래 카드가 대신 보여 주므로 칸은 옅게
  const tile = useAnimatedStyle(() => ({
    opacity: interpolate(opened.get(), [0, 1], [1, 0.35]),
    transform: [{ scale: interpolate(press.get(), [0, 1], [1, 0.94]) }],
  }));
  const pressTo = (to: 0 | 1) =>
    press.set(withTiming(to, { duration: reduceMotion ? 0 : MOTION.press, easing: EASE }));

  return (
    <Animated.View className="flex-1" style={enter}>
      <Pressable
        onPress={onPress}
        onPressIn={() => pressTo(1)}
        onPressOut={() => pressTo(0)}
        accessibilityRole="button"
        accessibilityLabel={subscriptionA11y(row, t)}
        accessibilityHint={open ? undefined : t("home.blocks.a11yOpenDay")}
        accessibilityState={{ expanded: open }}
      >
        <Animated.View
          className="items-center"
          style={tile}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <View
            className="rounded-circle items-center justify-center"
            // 구독 색은 사용자 데이터라 인라인 style로 칠함
            style={{ width: GRID.tile, height: GRID.tile, backgroundColor: background }}
          >
            <SubscriptionGlyph
              icon={sub.icon}
              size={32}
              color={text === "dark" ? onLightTile : onSub}
            />
            {isSoon(row.daysUntil) ? (
              <View className="absolute -top-2 -right-3 rounded-circle border-2 border-background bg-inverse-surface px-1.5 py-px">
                <Text
                  maxFontSizeMultiplier={1.1}
                  className="type-caption-strong text-inverse-ink"
                  numberOfLines={1}
                >
                  {row.daysUntil === 0
                    ? t("home.route.today")
                    : t("home.route.dDay", { days: String(row.daysUntil) })}
                </Text>
              </View>
            ) : null}
          </View>
          <Text {...TEXT} className="type-caption-strong text-ink text-center self-stretch mt-1.5">
            {sub.serviceName}
          </Text>
          <View className="flex-row items-center justify-center self-stretch gap-1">
            {row.changed ? <View className="size-1.5 rounded-full bg-changed-ink" /> : null}
            <Text
              {...TEXT}
              className={`type-caption shrink ${row.changed ? "text-changed-ink" : "text-ink-2"}`}
            >
              {formatMoney(sub.price, sub.currency || "KRW")}
            </Text>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
