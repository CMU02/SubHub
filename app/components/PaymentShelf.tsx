// 홈 결제 블록 줄 (DESIGN.md "Payment Blocks", 시그니처)
// 앞으로 30일을 날짜 순 블록으로 세우고, 고른 날까지 빠져나갈 금액을 아래에 보여 줌
// - 늘 하나가 펼쳐져 있음. 처음에는 가장 가까운 결제, 방금 추가한 구독이 있으면 그날
// - 다른 날을 누르면 펼친 블록이 화면 안에 들어오도록 줄을 옮김
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { EASE, MOTION } from "../constants/motion";
import type { HomePayment } from "../domain/home";
import { BLOCK, buildDayBlocks, type DayBlock, shelfScrollOffset } from "../domain/homeBlocks";
import { currencySymbol, type DisplayCurrency, formatFigure } from "../domain/money";
import { useTranslation } from "../hooks/useTranslation";
import { dateParams } from "../utils/dayLabel";
import { spokenMoney } from "../utils/subscriptionLabels";
import DayPaymentsSheet from "./DayPaymentsSheet";
import PaymentBlock from "./PaymentBlock";
import RollingFigure from "./RollingFigure";

interface PaymentShelfProps {
  payments: HomePayment[];
  today: Date;
  display: DisplayCurrency;
  /** 방금 추가한 구독 id. 그 구독의 날을 펼침 */
  newSubscriptionId: string | null;
  onOpenSubscription: (subscriptionId: string) => void;
}

export default function PaymentShelf({
  payments,
  today,
  display,
  newSubscriptionId,
  onOpenSubscription,
}: PaymentShelfProps) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const blocks = buildDayBlocks(payments, today, display);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [seenNewId, setSeenNewId] = useState<string | null>(null);
  // 저장 직후에는 id가 목록보다 먼저 올 수 있으므로, 그 구독의 블록이 실제로 생겼을 때 한 번만 펼침
  const fresh = blocks.find((b) => b.isNew);
  if (newSubscriptionId == null) {
    if (seenNewId != null) setSeenNewId(null);
  } else if (newSubscriptionId !== seenNewId && fresh) {
    setSeenNewId(newSubscriptionId);
    setSelectedKey(fresh.key);
  }
  // 고른 날의 결제가 사라졌으면(삭제, 날짜 변경) 가장 가까운 날로
  const index = Math.max(
    0,
    blocks.findIndex((b) => b.key === selectedKey),
  );
  const selected = blocks[index] as DayBlock<HomePayment> | undefined;

  // 연 순간의 날을 그대로 둠: 자정이 지나 그날 블록이 사라져도 시트가 갑자기 없어지지 않음
  const [sheetBlock, setSheetBlock] = useState<DayBlock<HomePayment> | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const [viewport, setViewport] = useState(0);
  const count = blocks.length;
  // seenNewId: 이미 펼쳐진 날에 구독을 추가하고 돌아와도 옆으로 밀어 둔 줄을 되돌림
  // biome-ignore lint/correctness/useExhaustiveDependencies: seenNewId가 바뀔 때도 다시 맞춤
  useEffect(() => {
    if (!viewport) return;
    const to = shelfScrollOffset({ index, count, viewport, current: offset.current });
    if (to === offset.current) return;
    offset.current = to;
    scrollRef.current?.scrollTo({ x: to, animated: !reduceMotion });
  }, [index, count, viewport, reduceMotion, seenNewId]);

  if (!selected) {
    return (
      <View className="mx-4 p-4 rounded-panel bg-surface">
        <Text className="type-callout text-ink-2">{t("home.blocks.none")}</Text>
      </View>
    );
  }

  const maxTotal = Math.max(...blocks.map((b) => b.total ?? 0));
  const dateLabelOf = (b: DayBlock<HomePayment>) =>
    t("home.blocks.dateFull", dateParams(b.date, t));
  const untilLabel = (b: DayBlock<HomePayment>) =>
    [
      t("home.blocks.a11yUntil", {
        date: dateLabelOf(b),
        amount: spokenMoney(b.cumulative, display, t),
      }),
      b.share == null ? null : t("home.blocks.a11yShare", { percent: String(b.share) }),
    ]
      .filter(Boolean)
      .join(", ");

  const select = (b: DayBlock<HomePayment>) => {
    setSelectedKey(b.key);
    AccessibilityInfo.announceForAccessibility(untilLabel(b));
  };

  return (
    <View>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onLayout={(e: LayoutChangeEvent) => setViewport(e.nativeEvent.layout.width)}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
          offset.current = e.nativeEvent.contentOffset.x;
        }}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: BLOCK.inset, gap: BLOCK.gap }}
      >
        {blocks.map((block, i) => (
          <PaymentBlock
            key={block.key}
            block={block}
            maxTotal={maxTotal}
            open={i === index}
            display={display}
            dateLabel={dateLabelOf(block)}
            onSelect={() => select(block)}
            onOpenSubscription={onOpenSubscription}
            onOpenDay={() => {
              setSheetBlock(block);
              setSheetOpen(true);
            }}
          />
        ))}
      </ScrollView>

      <DueByDay block={selected} display={display} accessibilityLabel={untilLabel(selected)} />

      <DayPaymentsSheet
        visible={sheetOpen}
        block={sheetBlock}
        display={display}
        onClose={() => setSheetOpen(false)}
        onOpenSubscription={onOpenSubscription}
      />
    </View>
  );
}

/** "11월 25일까지 빠져나가요 / ₩7,890 / 30일 결제의 10%" + 진행 막대 */
function DueByDay({
  block,
  display,
  accessibilityLabel,
}: {
  block: DayBlock<HomePayment>;
  display: DisplayCurrency;
  accessibilityLabel: string;
}) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const share = block.share ?? 0;
  const fill = useSharedValue(share);
  useEffect(() => {
    fill.set(withTiming(share, { duration: reduceMotion ? 0 : MOTION.block, easing: EASE }));
  }, [share, fill, reduceMotion]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.get()}%` }));

  return (
    <View className="px-5 mt-5" accessible accessibilityLabel={accessibilityLabel}>
      <Text className="type-callout text-ink-2" maxFontSizeMultiplier={1.5}>
        {t("home.blocks.until", dateParams(block.date, t))}
      </Text>
      <View className="flex-row items-end justify-between gap-3">
        <View className="flex-row items-end">
          <Text className="type-title-medium text-ink-3 mr-0.5 mb-1" maxFontSizeMultiplier={1.2}>
            {currencySymbol(display)}
          </Text>
          <RollingFigure
            value={formatFigure(block.cumulative, display)}
            className="type-large-title text-ink"
            lineHeight={41}
          />
        </View>
        {block.share == null ? null : (
          <Text
            className="type-footnote-medium text-ink-2 shrink text-right mb-2"
            maxFontSizeMultiplier={1.3}
          >
            {t("home.blocks.share", { percent: String(block.share) })}
          </Text>
        )}
      </View>
      <View className="mt-2 h-1.5 rounded-full bg-control-fill overflow-hidden">
        <Animated.View className="h-full rounded-full bg-brand" style={fillStyle} />
      </View>
    </View>
  );
}
