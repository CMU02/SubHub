// 결제 블록 하나 = 하루 (DESIGN.md "Payment Blocks")
// - 접힘: 폭 44, 높이는 그날 금액. 구독 색을 옅게 섞은 면 위에 아이콘. 같은 날 여러 개면 층으로 쌓음
// - 펼침: 폭 204, 높이 220. 하나면 이름·금액·D-n, 여러 개면 맨 위에 합계 줄, 아래에 구독 줄
// - 접힌 블록은 통째로 버튼 하나. 펼치면 하나인 날은 같은 버튼이 상세로 가고, 여러 개인 날은 안의 줄이 각각 버튼
// 치수와 층 높이 계산은 domain/homeBlocks.ts
import { type ComponentRef, type Ref, useEffect, useRef } from "react";
import { AccessibilityInfo, Pressable, Text, View } from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { EASE, MOTION } from "../constants/motion";
import type { HomePayment } from "../domain/home";
import {
  BLOCK,
  blockTint,
  collapsedHeight,
  collapsedLayers,
  type DayBlock,
  expandedLayers,
} from "../domain/homeBlocks";
import { type DisplayCurrency, formatMoney } from "../domain/money";
import { useReduceMotion } from "../hooks/useReduceMotion";
import { useTranslation } from "../hooks/useTranslation";
import { countKey } from "../utils/countKey";
import { spokenMoney } from "../utils/subscriptionLabels";
import IconTile from "./IconTile";
import { useTokenColors } from "./useTokenColors";

interface PaymentBlockProps {
  block: DayBlock<HomePayment>;
  /** 가장 많이 나가는 날의 금액 (높이 기준) */
  maxTotal: number;
  open: boolean;
  display: DisplayCurrency;
  /** "11월 25일 수요일" */
  dateLabel: string;
  onSelect: () => void;
  onOpenSubscription: (subscriptionId: string) => void;
  /** "외 n개" → 그날 전체 목록 */
  onOpenDay: () => void;
}

const FIXED = { maxFontSizeMultiplier: 1.2, numberOfLines: 1 } as const;
// 접힌 아이콘은 28. 펼친 크기로 그려 두고 줄여서 보임
const CLOSED_TILE = 28;
const CLOSED_INSET = 8;
const OPEN_INSET = 16;
// 펼친 합계 줄이 스크린 리더 초점을 받을 수 있게 된 뒤에 옮김
const FOCUS_DELAY_MS = 120;

/** 환산할 수 있으면 표시 통화, 없으면 원래 통화 금액 */
const amountLabel = (p: HomePayment, display: DisplayCurrency): string =>
  p.amount != null ? formatMoney(p.amount, display) : formatMoney(p.price, p.currency);

const spokenAmount = (p: HomePayment, display: DisplayCurrency, t: Translate): string =>
  p.amount != null ? spokenMoney(p.amount, display, t) : spokenMoney(p.price, p.currency, t);

type Translate = (key: string, params?: Record<string, string>) => string;

/** 요금 변경 / 방금 추가. 구독 색 위에서도 글자 대비가 유지되도록 surface 위에 씀 */
function StatusChip({ payment }: { payment: HomePayment }) {
  const { t } = useTranslation();
  if (!payment.changed && !payment.isNew) return null;
  return (
    <View className="self-start rounded-thumb bg-surface px-1.5 py-0.5">
      <Text
        {...FIXED}
        className={`type-caption-strong ${payment.isNew ? "text-brand-ink" : "text-changed-ink"}`}
      >
        {t(payment.isNew ? "home.blocks.new" : "home.blocks.changed")}
      </Text>
    </View>
  );
}

export default function PaymentBlock({
  block,
  maxTotal,
  open,
  display,
  dateLabel,
  onSelect,
  onOpenSubscription,
  onOpenDay,
}: PaymentBlockProps) {
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    progress.set(
      withTiming(open ? 1 : 0, { duration: reduceMotion ? 0 : MOTION.block, easing: EASE }),
    );
  }, [open, progress, reduceMotion]);

  const layerCount = block.visible.length + (block.rest.length ? 1 : 0);
  const closedHeight = collapsedHeight(block.total ?? 0, maxTotal, layerCount);

  const columnStyle = useAnimatedStyle(() => ({
    width: interpolate(progress.get(), [0, 1], [BLOCK.collapsed, BLOCK.expanded]),
  }));
  const blockStyle = useAnimatedStyle(() => ({
    height: interpolate(progress.get(), [0, 1], [closedHeight, BLOCK.height]),
    borderRadius: interpolate(progress.get(), [0, 1], [14, 22]),
  }));

  const dday =
    block.daysUntil === 0
      ? t("home.route.todayPayment")
      : t("home.route.dDay", { days: String(block.daysUntil) });
  const when =
    block.daysUntil === 0
      ? t("home.blocks.a11yToday")
      : t(countKey("home.blocks.a11yInDays", block.daysUntil), { days: String(block.daysUntil) });
  const [first] = block.members;
  const status = (p: { isNew?: boolean; changed?: boolean }) =>
    p.isNew ? `${t("home.blocks.new")}, ` : p.changed ? `${t("home.blocks.changed")}, ` : "";
  const amountText =
    block.members.length === 1
      ? spokenAmount(first, display, t)
      : block.total != null
        ? spokenMoney(block.total, display, t)
        : t("home.fxMissing");
  const blockLabel =
    status(block) +
    t("home.blocks.a11yBlock", {
      date: dateLabel,
      names:
        block.members.length > 1
          ? t("home.blocks.a11yNames", {
              name: first.name,
              count: String(block.members.length - 1),
            })
          : first.name,
      amount: amountText,
      when,
    });
  const openLabel = `${blockLabel}, ${t("home.blocks.a11yExpanded")}`;
  const paymentLabel = (p: HomePayment) =>
    `${status(p)}${p.name}, ${spokenAmount(p, display, t)}, ${when}`;

  // 펼침은 라벨로 알림: accessibilityState는 iOS가 접힘을 읽지 않고, Android는 쓰지 않는 접기 동작을 더함.
  // 하나인 날은 펼쳐도 덮개 버튼이 그대로 남아 스크린 리더 초점이 유지됨.
  // 여러 개인 날은 덮개가 사라지고 안의 줄이 드러나므로 맨 위 합계 줄로 초점을 옮김
  const single = block.members.length === 1;
  const headerRef = useRef<ComponentRef<typeof View>>(null);
  const selectDay = () => {
    onSelect();
    if (single) return;
    setTimeout(() => {
      if (headerRef.current) AccessibilityInfo.sendAccessibilityEvent(headerRef.current, "focus");
    }, FOCUS_DELAY_MS);
  };

  return (
    <Animated.View style={columnStyle} className="items-center">
      <View className="self-stretch justify-end" style={{ height: BLOCK.height }}>
        <Animated.View style={blockStyle} className="overflow-hidden">
          {/* 접혀 있을 때와 하나인 날은 안쪽 대신 아래의 덮개 버튼 하나만 읽힘 */}
          <View
            className="flex-1"
            importantForAccessibility={open && !single ? "auto" : "no-hide-descendants"}
            accessibilityElementsHidden={!open || single}
          >
            {single ? (
              <SingleLayer
                payment={first}
                amount={amountLabel(first, display)}
                dday={dday}
                progress={progress}
              />
            ) : (
              <StackedLayers
                block={block}
                closedHeight={closedHeight}
                display={display}
                dday={dday}
                progress={progress}
                onOpenSubscription={onOpenSubscription}
                onOpenDay={onOpenDay}
                paymentLabel={paymentLabel}
                headerLabel={openLabel}
                headerRef={headerRef}
              />
            )}
          </View>
          {open && !single ? null : (
            <Pressable
              onPress={open ? () => onOpenSubscription(first.subscriptionId) : selectDay}
              accessibilityRole="button"
              accessibilityLabel={open ? openLabel : blockLabel}
              accessibilityHint={t(open ? "home.blocks.a11yOpenDetail" : "home.blocks.a11yOpenDay")}
              className={`absolute inset-0 ${open ? "active:bg-ink/5" : "active:bg-ink/10"}`}
            />
          )}
        </Animated.View>
      </View>

      {/* 날짜: 블록 버튼이 이미 읽으므로 스크린 리더에는 숨김. 접힌 폭보다 넓어도 가운데에 둠 */}
      <View
        className="mt-2 flex-row items-center justify-center gap-1"
        style={{ width: open ? BLOCK.expanded : BLOCK.collapsed + BLOCK.gap }}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {!open && block.changed ? <View className="size-1.5 rounded-full bg-changed-ink" /> : null}
        <Text {...FIXED} className={`type-caption ${open ? "text-ink" : "text-ink-2"}`}>
          {open ? dateLabel : t("home.blocks.dayShort", { day: String(block.date.getDate()) })}
        </Text>
      </View>
    </Animated.View>
  );
}

/** 접힘 ↔ 펼침에 따라 옅은 색에서 조금 진한 색으로 */
function useTintStyle(color: string, progress: SharedValue<number>) {
  const { blockGround, blockGroundOpen } = useTokenColors();
  const closed = blockTint(color, blockGround, false);
  const opened = blockTint(color, blockGroundOpen, true);
  return useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [closed, opened]),
  }));
}

/** 펼치면서 나타나는 글자. 접히는 동안 좁은 폭에서 글자가 눌리지 않도록 앞쪽에서 빨리 사라짐 */
function useInfoStyle(progress: SharedValue<number>) {
  return useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.35, 1], [0, 1], "clamp"),
  }));
}

function SingleLayer({
  payment,
  amount,
  dday,
  progress,
}: {
  payment: HomePayment;
  amount: string;
  dday: string;
  progress: SharedValue<number>;
}) {
  const tint = useTintStyle(payment.color, progress);
  const info = useInfoStyle(progress);
  const tile = useAnimatedStyle(() => {
    const p = progress.get();
    const at = interpolate(p, [0, 1], [CLOSED_INSET, OPEN_INSET]);
    return {
      transform: [
        { translateX: at },
        { translateY: at },
        { scale: interpolate(p, [0, 1], [CLOSED_TILE / 40, 1]) },
      ],
    };
  });
  return (
    <Animated.View style={tint} className="flex-1">
      <Animated.View className="absolute top-0 left-0" style={[tile, TOP_LEFT]}>
        <IconTile size="block" color={payment.color} icon={payment.icon} />
      </Animated.View>
      <Animated.View
        className="absolute left-0 bottom-0 p-4 justify-between"
        style={[info, { width: BLOCK.expanded, height: BLOCK.height }]}
      >
        <Text {...FIXED} className="type-countdown text-ink text-right mt-1 ml-12">
          {dday}
        </Text>
        <View>
          <StatusChip payment={payment} />
          <Text {...FIXED} className="type-headline text-ink mt-1">
            {payment.name}
          </Text>
          <Text {...FIXED} adjustsFontSizeToFit className="type-title text-ink">
            {amount}
          </Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

function StackedLayers({
  block,
  closedHeight,
  display,
  dday,
  progress,
  onOpenSubscription,
  onOpenDay,
  paymentLabel,
  headerLabel,
  headerRef,
}: {
  block: DayBlock<HomePayment>;
  closedHeight: number;
  display: DisplayCurrency;
  dday: string;
  progress: SharedValue<number>;
  onOpenSubscription: (subscriptionId: string) => void;
  onOpenDay: () => void;
  paymentLabel: (p: HomePayment) => string;
  headerLabel: string;
  headerRef: Ref<ComponentRef<typeof View>>;
}) {
  const { t } = useTranslation();
  const info = useInfoStyle(progress);
  const hasRest = block.rest.length > 0;
  const closed = collapsedLayers(
    [...block.visible.map((p) => p.amount ?? 0), ...(hasRest ? [block.restTotal ?? 0] : [])],
    closedHeight,
  );
  const opened = expandedLayers(block.visible.length, hasRest);
  const header = useAnimatedStyle(() => ({
    height: interpolate(progress.get(), [0, 1], [0, opened.header]),
    marginBottom: interpolate(progress.get(), [0, 1], [0, BLOCK.layerGap]),
  }));
  const caption = block.isNew ? "new" : block.changed ? "changed" : null;
  const restCount = String(block.rest.length);

  return (
    <>
      <Animated.View style={header} className="overflow-hidden bg-surface">
        <Animated.View
          className="flex-row items-center justify-between px-4"
          style={[info, { width: BLOCK.expanded, height: BLOCK.header }]}
          ref={headerRef}
          accessible
          accessibilityRole="header"
          accessibilityLabel={headerLabel}
        >
          <View className="flex-1 min-w-0 mr-2">
            <Text
              {...FIXED}
              className={
                caption === "new"
                  ? "type-footnote-medium text-brand-ink"
                  : caption === "changed"
                    ? "type-footnote-medium text-changed-ink"
                    : "type-footnote-medium text-ink-2"
              }
            >
              {caption
                ? t(`home.blocks.${caption}`)
                : t("home.blocks.sum", { count: String(block.members.length) })}
            </Text>
            {block.total == null ? null : (
              <Text {...FIXED} adjustsFontSizeToFit className="type-headline text-ink">
                {formatMoney(block.total, display)}
              </Text>
            )}
          </View>
          <Text
            {...FIXED}
            className={
              block.daysUntil === 0 ? "type-callout-strong text-ink" : "type-countdown text-ink"
            }
          >
            {dday}
          </Text>
        </Animated.View>
      </Animated.View>
      {block.visible.map((payment, i) => (
        <Layer
          key={payment.id}
          payment={payment}
          amount={amountLabel(payment, display)}
          closedHeight={closed[i]}
          openHeight={opened.rows}
          first={i === 0}
          progress={progress}
          onPress={() => onOpenSubscription(payment.subscriptionId)}
          accessibilityLabel={paymentLabel(payment)}
        />
      ))}
      {hasRest ? (
        <RestLayer
          closedHeight={closed[closed.length - 1]}
          openHeight={opened.rest}
          shortLabel={t("home.blocks.moreShort", { count: restCount })}
          label={t("home.blocks.more", { count: restCount })}
          amount={block.restTotal == null ? "" : formatMoney(block.restTotal, display)}
          progress={progress}
          onPress={onOpenDay}
          accessibilityLabel={[
            t("home.blocks.a11yMore", { count: restCount }),
            block.restTotal == null ? null : spokenMoney(block.restTotal, display, t),
          ]
            .filter(Boolean)
            .join(", ")}
        />
      ) : null}
    </>
  );
}

function Layer({
  payment,
  amount,
  closedHeight,
  openHeight,
  first,
  progress,
  onPress,
  accessibilityLabel,
}: {
  payment: HomePayment;
  amount: string;
  closedHeight: number;
  openHeight: number;
  first: boolean;
  progress: SharedValue<number>;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const { t } = useTranslation();
  const tint = useTintStyle(payment.color, progress);
  const info = useInfoStyle(progress);
  const size = useAnimatedStyle(() => ({
    height: interpolate(progress.get(), [0, 1], [closedHeight, openHeight]),
  }));
  const closedTop = Math.min(CLOSED_INSET, (closedHeight - CLOSED_TILE) / 2);
  const openTop = (openHeight - 32) / 2;
  const tile = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      transform: [
        { translateX: interpolate(p, [0, 1], [CLOSED_INSET, OPEN_INSET]) },
        { translateY: interpolate(p, [0, 1], [closedTop, openTop]) },
        { scale: interpolate(p, [0, 1], [CLOSED_TILE / 32, 1]) },
      ],
    };
  });
  return (
    <Animated.View
      style={[size, tint, first ? null : { marginTop: BLOCK.layerGap }]}
      className="overflow-hidden"
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={t("home.blocks.a11yOpenDetail")}
        className="flex-1 active:bg-ink/5"
      >
        <Animated.View className="absolute top-0 left-0" style={[tile, TOP_LEFT]}>
          <IconTile size="sm" color={payment.color} icon={payment.icon} />
        </Animated.View>
        <Animated.View
          className="absolute top-0 left-0 justify-center pl-[58px] pr-3"
          style={[info, { width: BLOCK.expanded, height: openHeight }]}
        >
          <View className="flex-row items-center gap-1">
            <Text {...FIXED} className="type-footnote-medium text-ink shrink">
              {payment.name}
            </Text>
            {payment.isNew || payment.changed ? (
              <View
                className={`size-1.5 rounded-full ${payment.isNew ? "bg-brand-ink" : "bg-changed-ink"}`}
              />
            ) : null}
          </View>
          <Text {...FIXED} adjustsFontSizeToFit className="type-body-strong text-ink">
            {amount}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function RestLayer({
  closedHeight,
  openHeight,
  shortLabel,
  label,
  amount,
  progress,
  onPress,
  accessibilityLabel,
}: {
  closedHeight: number;
  openHeight: number;
  shortLabel: string;
  label: string;
  amount: string;
  progress: SharedValue<number>;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const info = useInfoStyle(progress);
  const size = useAnimatedStyle(() => ({
    height: interpolate(progress.get(), [0, 1], [closedHeight, openHeight]),
  }));
  const short = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.35], [1, 0], "clamp"),
  }));
  return (
    <Animated.View
      style={[size, { marginTop: BLOCK.layerGap }]}
      className="overflow-hidden bg-control-fill"
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        className="flex-1 active:bg-ink/5"
      >
        <Animated.View
          className="absolute inset-y-0 left-0 items-center justify-center"
          style={[short, { width: BLOCK.collapsed }]}
        >
          <Text {...FIXED} className="type-callout-strong text-ink">
            {shortLabel}
          </Text>
        </Animated.View>
        <Animated.View
          className="absolute top-0 left-0 flex-row items-center justify-between px-4"
          style={[info, { width: BLOCK.expanded, height: openHeight }]}
        >
          <Text {...FIXED} className="type-callout-strong text-ink">
            {label}
          </Text>
          <Text {...FIXED} className="type-callout-strong text-ink">
            {amount}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const TOP_LEFT = { transformOrigin: "top left" } as const;
