// 한 판의 조각 하나 = 결제 하나 (DESIGN.md "Payment Board")
// - 바탕은 구독 색. 밝은 색 위에는 짙은 글자, 나머지에는 흰 글자 (@subhub/shared의 boardColor)
// - 접힘: 글리프, 자리가 있으면 금액. 고름: 글리프, D-n, 이름, 금액
// - 조각은 늘 같은 버튼 하나. 접힌 조각을 누르면 고르고, 고른 조각을 누르면 상세로 감
import { boardColor, type BoardPiece as Rect } from "@subhub/shared";
import { type ReactNode, useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { EASE, MOTION } from "../constants/motion";
import type { HomePayment } from "../domain/home";
import { amountPlace } from "../domain/homeBoard";
import { useReduceMotion } from "../hooks/useReduceMotion";
import { useTranslation } from "../hooks/useTranslation";
import SubscriptionGlyph from "./SubscriptionGlyph";
import { useTokenColors } from "./useTokenColors";

const FIXED = { maxFontSizeMultiplier: 1.2, numberOfLines: 1 } as const;
const GLYPH = { closed: 22, open: 28 } as const;
const PAD = { closed: 12, open: 16 } as const;
const RADIUS = { closed: 16, open: 22 } as const;
// 접힌 조각의 금액 자리 (domain/homeBoard.ts amountPlace)
const AMOUNT_BOX = {
  below: "absolute left-3 right-2 bottom-2.5",
  beside: "absolute left-12 right-3 inset-y-0 items-end justify-center",
} as const;
const TOP_LEFT = { transformOrigin: "top left" } as const;

/** 자리와 크기를 새 배치로 옮김. 처음 나타날 때는 order만큼 기다렸다 제자리에서 커짐 */
function useRectStyle(rect: Rect, order: number) {
  const reduceMotion = useReduceMotion();
  const x = useSharedValue(rect.x);
  const y = useSharedValue(rect.y);
  const width = useSharedValue(rect.width);
  const height = useSharedValue(rect.height);
  const shown = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    const config = { duration: reduceMotion ? 0 : MOTION.block, easing: EASE };
    x.set(withTiming(rect.x, config));
    y.set(withTiming(rect.y, config));
    width.set(withTiming(rect.width, config));
    height.set(withTiming(rect.height, config));
  }, [rect.x, rect.y, rect.width, rect.height, reduceMotion, x, y, width, height]);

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

  return useAnimatedStyle(() => ({
    left: x.get(),
    top: y.get(),
    width: width.get(),
    height: height.get(),
    opacity: shown.get(),
    transform: [{ scale: interpolate(shown.get(), [0, 1], [0.9, 1]) }],
  }));
}

function PieceFrame({
  rect,
  order,
  open,
  background,
  label,
  hint,
  onPress,
  children,
}: {
  rect: Rect;
  order: number;
  open: SharedValue<number>;
  /** 구독 색. 없으면 control-fill */
  background?: string;
  label: string;
  hint?: string;
  onPress: () => void;
  children: ReactNode;
}) {
  const place = useRectStyle(rect, order);
  const corner = useAnimatedStyle(() => ({
    borderRadius: interpolate(open.get(), [0, 1], [RADIUS.closed, RADIUS.open]),
  }));
  return (
    <Animated.View
      className={`absolute overflow-hidden ${background ? "" : "bg-control-fill"}`}
      // 구독 색은 사용자 데이터라 인라인 style로 칠함
      style={[place, corner, background ? { backgroundColor: background } : null]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
        className="flex-1 active:bg-ink/10"
      >
        <View
          className="flex-1"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          {children}
        </View>
      </Pressable>
    </Animated.View>
  );
}

interface BoardPieceProps {
  payment: HomePayment;
  rect: Rect;
  /** 이 조각을 골랐을 때의 폭. 커지는 동안 글자가 다시 줄바꿈되지 않게 미리 이 폭으로 그림 */
  openWidth: number;
  order: number;
  open: boolean;
  /** "₩7,890" */
  amount: string;
  /** "D-2" */
  dday: string;
  label: string;
  hint: string;
  onPress: () => void;
}

export default function BoardPiece({
  payment,
  rect,
  openWidth,
  order,
  open,
  amount,
  dday,
  label,
  hint,
  onPress,
}: BoardPieceProps) {
  const { t } = useTranslation();
  const tokens = useTokenColors();
  const reduceMotion = useReduceMotion();
  const { background, text } = boardColor(payment.color);
  const ink = text === "dark" ? "text-on-light-tile" : "text-on-sub";

  const progress = useSharedValue(open ? 1 : 0);
  const place = amountPlace(rect);
  const showAmount = !open && place != null;
  const closedAmount = useSharedValue(showAmount ? 1 : 0);
  useEffect(() => {
    const config = { duration: reduceMotion ? 0 : MOTION.block, easing: EASE };
    progress.set(withTiming(open ? 1 : 0, config));
    closedAmount.set(withTiming(showAmount ? 1 : 0, config));
  }, [open, showAmount, reduceMotion, progress, closedAmount]);

  const glyph = useAnimatedStyle(() => {
    const at = interpolate(progress.get(), [0, 1], [PAD.closed, PAD.open]);
    return {
      transform: [
        { translateX: at },
        { translateY: at },
        { scale: interpolate(progress.get(), [0, 1], [GLYPH.closed / GLYPH.open, 1]) },
      ],
    };
  });
  // 접히는 동안 좁은 폭에서 글자가 잘려 보이지 않도록 앞쪽에서 빨리 사라짐
  const info = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.35, 1], [0, 1], "clamp"),
  }));
  const closed = useAnimatedStyle(() => ({ opacity: closedAmount.get() }));

  return (
    <PieceFrame
      rect={rect}
      order={order}
      open={progress}
      background={background}
      label={label}
      hint={hint}
      onPress={onPress}
    >
      <Animated.View className="absolute top-0 left-0" style={[glyph, TOP_LEFT]}>
        <SubscriptionGlyph
          icon={payment.icon}
          size={GLYPH.open}
          color={text === "dark" ? tokens.onLightTile : tokens.onSub}
        />
      </Animated.View>

      {/* 접힌 조각의 요금 변경·방금 추가 표시. 고르면 글로 보여 줌 */}
      {!open && (payment.changed || payment.isNew) ? (
        <View
          // 좁은 조각에서는 글리프와 겹치지 않게 아래로
          className={`absolute size-2 rounded-full bg-on-sub ${place === "below" ? "top-3 right-3" : "bottom-3 left-3"}`}
        />
      ) : null}

      <Animated.View className={AMOUNT_BOX[place ?? "below"]} style={closed}>
        <Text {...FIXED} adjustsFontSizeToFit className={`type-callout-strong ${ink}`}>
          {amount}
        </Text>
      </Animated.View>

      <Animated.View
        className="absolute left-0 top-0 h-8 mt-3.5 pl-14 pr-4 flex-row items-center justify-end gap-2"
        style={[info, { width: openWidth }]}
      >
        <StatusChip payment={payment} label={t} />
        <Text {...FIXED} className={`type-countdown ${ink}`}>
          {dday}
        </Text>
      </Animated.View>
      <Animated.View
        className="absolute left-0 bottom-0 px-4 pb-3"
        style={[info, { width: openWidth }]}
      >
        <Text {...FIXED} className={`type-headline ${ink}`}>
          {payment.name}
        </Text>
        <Text {...FIXED} adjustsFontSizeToFit className={`type-title ${ink}`}>
          {amount}
        </Text>
      </Animated.View>
    </PieceFrame>
  );
}

/** 요금 변경 / 방금 추가. 구독 색 위에서도 글자 대비가 유지되도록 surface 위에 씀 */
function StatusChip({
  payment,
  label: t,
}: {
  payment: HomePayment;
  label: (key: string) => string;
}) {
  if (!payment.changed && !payment.isNew) return null;
  return (
    <View className="shrink rounded-thumb bg-surface px-1.5 py-0.5">
      <Text
        {...FIXED}
        className={`type-caption-strong ${payment.isNew ? "text-brand-ink" : "text-changed-ink"}`}
      >
        {t(payment.isNew ? "home.blocks.new" : "home.blocks.changed")}
      </Text>
    </View>
  );
}

/** 금액이 작은 결제를 묶은 조각. 고를 수 없고 누르면 목록 시트를 엶 */
export function RestPiece({
  rect,
  order,
  count,
  amount,
  label,
  onPress,
}: {
  rect: Rect;
  order: number;
  /** "+3" */
  count: string;
  amount: string | null;
  label: string;
  onPress: () => void;
}) {
  const open = useSharedValue(0);
  const place = amount == null ? null : amountPlace(rect);
  return (
    <PieceFrame rect={rect} order={order} open={open} label={label} onPress={onPress}>
      <Text {...FIXED} className="absolute left-3 top-2.5 type-headline text-ink">
        {count}
      </Text>
      {place ? (
        <View className={AMOUNT_BOX[place]}>
          <Text {...FIXED} adjustsFontSizeToFit className="type-callout-strong text-ink">
            {amount}
          </Text>
        </View>
      ) : null}
    </PieceFrame>
  );
}
