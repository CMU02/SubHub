// 아이콘 판에서 누른 구독의 카드 (DESIGN.md "Icon Grid" → Open card)
// 줄마다 자리가 하나씩 있고, 펼치면 높이가 생기며 아래 줄을 밀어냄. 누르면 구독 상세로 감
import { boardColor } from "@subhub/shared";
import { ChevronRight } from "lucide-react-native";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { EASE, MOTION } from "../constants/motion";
import { normalizeBillingCycle } from "../domain/billing";
import type { HomeRow } from "../domain/home";
import { GRID, type Rect } from "../domain/homeGrid";
import { type DisplayCurrency, formatMoney } from "../domain/money";
import { FALLBACK_TILE_COLOR } from "../domain/tileGlyph";
import { useReduceMotion } from "../hooks/useReduceMotion";
import { useTranslation } from "../hooks/useTranslation";
import { dateParams, ddayLabel } from "../utils/dayLabel";
import { subscriptionA11y } from "../utils/gridLabels";
import { type GridA11yActions, LONG_PRESS } from "./GridCell";
import SubscriptionGlyph from "./SubscriptionGlyph";
import { useTokenColors } from "./useTokenColors";

const FIXED = { maxFontSizeMultiplier: 1.2, numberOfLines: 1 } as const;

interface GridPanelProps {
  /** 이 줄에서 펼친 구독. 없으면 null */
  row: HomeRow | null;
  /** 누른 칸의 가로 위치 (0~1). 카드가 그쪽에서 커짐 */
  origin: number;
  isNew: boolean;
  display: DisplayCurrency;
  onOpenSubscription: (subscriptionId: string) => void;
  onMenu: (row: HomeRow, rect: Rect) => void;
  a11yActions: (row: HomeRow) => GridA11yActions;
}

export default function GridPanel({
  row,
  origin,
  isNew,
  display,
  onOpenSubscription,
  onMenu,
  a11yActions,
}: GridPanelProps) {
  const reduceMotion = useReduceMotion();
  const open = row != null;
  // 접히는 동안에도 내용이 남아 있도록 마지막에 펼친 구독을 기억함
  const [last, setLast] = useState({ row, origin, isNew });
  if (row && (row !== last.row || origin !== last.origin || isNew !== last.isNew)) {
    setLast({ row, origin, isNew });
  }

  const progress = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    progress.set(
      withTiming(open ? 1 : 0, {
        duration: reduceMotion ? 0 : open ? MOTION.block : MOTION.menuClose,
        easing: EASE,
      }),
    );
  }, [open, reduceMotion, progress]);

  const slot = useAnimatedStyle(() => ({
    height: progress.get() * (GRID.panelHeight + GRID.rowGap),
    // 접힐 때 아래 줄이 올라오기 전에 먼저 사라짐
    opacity: interpolate(progress.get(), [0.25, 0.85], [0, 1], "clamp"),
  }));
  const grow = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(progress.get(), [0, 1], [0.9, 1]) }],
  }));

  if (!last.row) return null;
  const fade = reduceMotion ? undefined : MOTION.tab;
  return (
    <Animated.View
      className="overflow-hidden"
      style={slot}
      pointerEvents={open ? "auto" : "none"}
      importantForAccessibility={open ? "auto" : "no-hide-descendants"}
      accessibilityElementsHidden={!open}
    >
      <Animated.View
        style={[
          { height: GRID.panelHeight, marginTop: GRID.rowGap },
          { transformOrigin: `${last.origin * 100}% 0%` },
          grow,
        ]}
      >
        <Animated.View
          // 같은 줄의 다른 구독을 누르면 자리는 그대로 두고 색과 글자만 바뀜
          key={last.row.subscription.id}
          className="absolute inset-0"
          entering={fade ? FadeIn.duration(fade) : undefined}
          exiting={fade ? FadeOut.duration(fade) : undefined}
        >
          <Card
            row={last.row}
            isNew={last.isNew}
            display={display}
            onPress={onOpenSubscription}
            onMenu={onMenu}
            a11yActions={a11yActions(last.row)}
          />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

/** 펼친 카드. onPress가 없으면 그림만 (꾹 눌렀을 때 떠오르는 모습) */
export function Card({
  row,
  isNew,
  display,
  onPress,
  onMenu,
  a11yActions,
}: {
  row: HomeRow;
  isNew: boolean;
  display: DisplayCurrency;
  onPress?: (subscriptionId: string) => void;
  onMenu?: (row: HomeRow, rect: Rect) => void;
  a11yActions?: GridA11yActions;
}) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const { t } = useTranslation();
  const { onLightTile, onSub } = useTokenColors();
  const sub = row.subscription;
  const { background, text } = boardColor(sub.color || FALLBACK_TILE_COLOR);
  const ink = text === "dark" ? "text-on-light-tile" : "text-on-sub";
  const glyph = text === "dark" ? onLightTile : onSub;
  const status = isNew ? "new" : row.changed ? "changed" : null;
  const cycle = t(`addSubscription.cycles.${normalizeBillingCycle(sub.billingCycle)}`);
  const converted =
    row.converted == null
      ? null
      : t("home.list.converted", { amount: formatMoney(row.converted, display) });

  return (
    <Pressable
      ref={ref}
      onPress={() => onPress?.(sub.id)}
      onLongPress={() =>
        ref.current?.measureInWindow((x, y, width, height) =>
          onMenu?.(row, { x, y, width, height }),
        )
      }
      delayLongPress={LONG_PRESS}
      accessibilityActions={a11yActions?.actions}
      onAccessibilityAction={(e) => a11yActions?.run(e.nativeEvent.actionName)}
      className="flex-1 rounded-circle overflow-hidden active:opacity-90"
      style={{ backgroundColor: background }}
      accessibilityRole="button"
      accessibilityLabel={[isNew && t("home.blocks.new"), subscriptionA11y(row, t), converted]
        .filter(Boolean)
        .join(", ")}
      accessibilityHint={t("home.blocks.a11yOpenDetail")}
    >
      <View
        className="flex-1 justify-between px-5 pt-4 pb-3.5"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <View className="flex-row items-center gap-2.5">
          <SubscriptionGlyph icon={sub.icon} size={32} color={glyph} />
          {/* 구독 색 위에서도 글자 대비가 유지되도록 surface 위에 씀 */}
          {status ? (
            <View className="rounded-thumb bg-surface px-1.5 py-0.5">
              <Text
                {...FIXED}
                className={`type-caption-strong ${isNew ? "text-brand-ink" : "text-changed-ink"}`}
              >
                {t(`home.blocks.${status}`)}
              </Text>
            </View>
          ) : null}
          <View className="flex-1" />
          {row.daysUntil == null ? null : (
            <Text {...FIXED} className={`type-countdown figure-edge ${ink}`}>
              {ddayLabel(row.daysUntil, t)}
            </Text>
          )}
        </View>
        <View className="flex-row items-end gap-3">
          <View className="flex-1">
            <View className="flex-row items-center gap-0.5">
              <Text {...FIXED} className={`type-headline shrink ${ink}`}>
                {sub.serviceName}
              </Text>
              <ChevronRight size={18} color={glyph} />
            </View>
            <Text {...FIXED} className={`type-footnote-medium ${ink}`}>
              {row.nextDate
                ? `${t("detail.dateShort", dateParams(row.nextDate, t))} · ${cycle}`
                : cycle}
            </Text>
          </View>
          <View className="items-end">
            {converted ? (
              <Text {...FIXED} className={`type-footnote-medium ${ink}`}>
                {converted}
              </Text>
            ) : null}
            <Text {...FIXED} className={`type-title figure-edge ${ink}`}>
              {formatMoney(sub.price, sub.currency || "KRW")}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
