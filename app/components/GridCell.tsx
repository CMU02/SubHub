// 아이콘 판의 칸 하나 = 구독 하나 (DESIGN.md "Icon Grid")
// 구독 색 타일 + 이름 + 요금. 누르면 펼치고, 꾹 누르면 메뉴. 7일 안의 결제에는 D-n. 바뀐 요금은 점과 색으로 표시하고 펼치면 글로 보여 줌
import { boardColor } from "@subhub/shared";
import { type ComponentRef, useEffect, useRef } from "react";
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
import { isSoon, type Rect } from "../domain/homeGrid";
import { formatMoney } from "../domain/money";
import { FALLBACK_TILE_COLOR } from "../domain/tileGlyph";
import { useReduceMotion } from "../hooks/useReduceMotion";
import { useTranslation } from "../hooks/useTranslation";
import { subscriptionA11y } from "../utils/gridLabels";
import SubscriptionGlyph from "./SubscriptionGlyph";
import { useTokenColors } from "./useTokenColors";

/** 꾹 누르기로 보는 시간 (ms) */
export const LONG_PRESS = 350;

const TEXT = { maxFontSizeMultiplier: 1.3, numberOfLines: 1 } as const;

interface GridCellProps {
  row: HomeRow;
  /** 처음 나타나는 차례 */
  order: number;
  open: boolean;
  /** 타일 한 변 */
  tile: number;
  /** 이름과 요금의 높이. 첫 칸에서만 잼 */
  onLabelHeight?: (height: number) => void;
  onPress: () => void;
  /** 꾹 누름. 창 안에서 타일의 자리 */
  onMenu: (rect: Rect) => void;
  /** 스크린 리더에서 메뉴 대신 바로 고르는 행동 */
  a11yActions: GridA11yActions;
}

export interface GridA11yActions {
  actions: { name: string; label: string }[];
  run: (name: string) => void;
}

export default function GridCell({
  row,
  order,
  open,
  tile: tileSize,
  onLabelHeight,
  onPress,
  onMenu,
  a11yActions,
}: GridCellProps) {
  const tileRef = useRef<ComponentRef<typeof View>>(null);
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();
  const sub = row.subscription;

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
        onLongPress={() =>
          tileRef.current?.measureInWindow((x, y, width, height) => onMenu({ x, y, width, height }))
        }
        delayLongPress={LONG_PRESS}
        accessibilityActions={a11yActions.actions}
        onAccessibilityAction={(e) => a11yActions.run(e.nativeEvent.actionName)}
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
          <View ref={tileRef} collapsable={false}>
            <TileFace row={row} size={tileSize} />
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
          <View
            className="self-stretch pt-1.5"
            onLayout={onLabelHeight ? (e) => onLabelHeight(e.nativeEvent.layout.height) : undefined}
          >
            <Text {...TEXT} className="type-caption-strong text-ink text-center">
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
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** 구독 색 타일과 글리프. 꾹 눌렀을 때 떠오르는 그림에도 씀 */
export function TileFace({ row, size }: { row: HomeRow; size: number }) {
  const { onLightTile, onSub } = useTokenColors();
  const { background, text } = boardColor(row.subscription.color || FALLBACK_TILE_COLOR);
  return (
    <View
      className="rounded-circle items-center justify-center"
      // 구독 색은 사용자 데이터라 인라인 style로 칠함
      style={{ width: size, height: size, backgroundColor: background }}
    >
      <SubscriptionGlyph
        icon={row.subscription.icon}
        size={size / 2}
        color={text === "dark" ? onLightTile : onSub}
      />
    </View>
  );
}
