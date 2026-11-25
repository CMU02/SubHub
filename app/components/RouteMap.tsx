// 결제 노선도 카드 (DESIGN.md "Route Map", 시그니처)
// 흰 surface 카드: 머리 줄 → 156 높이 트랙(6pt 민트 선, 오늘 점, 7·14·21·30일 눈금, 정류장) → 눈금 줄.
// 정류장 위치·묶음·라벨 방향은 domain/route.ts(layoutRoute)가 정하고, 여기서는 그 결과만 그림
// 날짜가 바뀌면 정류장 층이 지난 날수만큼 왼쪽으로 미끄러짐 (200ms, standard easing). 동작 줄이기에서는 교차 페이드
import { createContext, useContext, useMemo, useState } from "react";
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  type EntryExitAnimationFunction,
  FadeIn,
  FadeOut,
  useReducedMotion,
  withTiming,
} from "react-native-reanimated";
import Svg, { Line } from "react-native-svg";
import { DEFAULT_DISPLAY_CURRENCY, type DisplayCurrency, formatMoney } from "../domain/money";
import {
  dayRange,
  layoutRoute,
  ROUTE_WINDOW_DAYS,
  type RouteOrigin,
  type RoutePayment,
  type RouteShift,
  type RouteStop as RouteStopModel,
  routeShift,
  shortName,
  stopX,
} from "../domain/route";
import { useTranslation } from "../hooks/useTranslation";
import Button from "./Button";
import {
  CountBadge,
  discSize,
  ORIGIN_SIZE,
  STOP_SIZE,
  Stem,
  StopDisc,
  TODAY_SIZE,
  TodayDot,
} from "./RouteStop";
import { useTokenColors } from "./useTokenColors";

/** 노선도에 올릴 결제: 라벨에 원래 통화 금액을 쓰기 위해 price·currency를 함께 받음 */
export interface RouteMapPayment extends RoutePayment {
  price: number;
  currency: string;
}

interface RouteMapProps {
  payments: RouteMapPayment[];
  today: Date;
  /** 묶음 합계를 보여 줄 통화 (설정 → 통화). 각 결제의 amount가 이 통화 */
  display?: DisplayCurrency;
  /** 구독이 하나도 없을 때: 점선 노선 + 추가 행동 */
  empty?: boolean;
  onCapture?: () => void;
  onManual?: () => void;
  /** "+n개 더" → 결제 예정 탭 */
  onPressMore?: () => void;
}

// 트랙 치수 (DESIGN.md: 156 높이, 선은 가운데)
const TRACK_HEIGHT = 156;
const MID = TRACK_HEIGHT / 2;
const LINE = 6;
const TICK_HEIGHT = 14;
const TICK_DAYS = [7, 14, 21, ROUTE_WINDOW_DAYS] as const;
const NEAR_GAP = 34; // 큰 라벨과 선 사이 (줄기로 이음)
const FAR_GAP = 14; // 작은 라벨과 선 사이
const NEAR_LABEL_HEIGHT = 42; // Countdown 26 + Caption Strong 16
const FAR_LABEL_HEIGHT = 16;
const FAR_BOX = 140; // 가운데 정렬용 넉넉한 상자
const EMPTY_TRACK_HEIGHT = 40;

// 트랙 안 글자는 정해진 픽셀 폭으로 배치하므로 글자 크기 확대를 따르지 않음
const FIXED = { allowFontScaling: false } as const;

// 날짜가 바뀔 때의 이동 (design.json motion: 200ms, standard easing cubic-bezier(0.2, 0, 0, 1))
const SHIFT_DURATION = 200;
const SHIFT = { duration: SHIFT_DURATION, easing: Easing.bezier(0.2, 0, 0, 1) };
// 미끄러져 들어오는 정류장을 카드 안쪽 여백(p-4)까지만 보이게 자름
const CARD_PADDING = 16;

/** 새 날의 정류장 층: 어제 자리(dx만큼 오른쪽)에서 시작해 제자리로 */
const slideIn =
  (dx: number): EntryExitAnimationFunction =>
  () => {
    "worklet";
    return {
      initialValues: { transform: [{ translateX: dx }] },
      animations: { transform: [{ translateX: withTiming(0, SHIFT) }] },
    };
  };

const colorsOf = (members: RoutePayment[], subGray: string): string[] => {
  if (members.length <= 1) return [members[0]?.color ?? subGray];
  return [members[0].color, members.length >= 3 ? subGray : members[1].color];
};

// 묶음 합계: 표시 통화로 환산한 금액만 더함 (환율이 없는 결제는 빠짐)
const sum = (members: RoutePayment[]) => members.reduce((s, m) => s + (m.amount ?? 0), 0);

// 묶음 합계의 통화. 정류장·라벨 컴포넌트가 깊이 있어 props 대신 context로 넘김
const DisplayCurrencyContext = createContext<DisplayCurrency>(DEFAULT_DISPLAY_CURRENCY);
const useSumLabel = () => {
  const display = useContext(DisplayCurrencyContext);
  return (members: RoutePayment[]) => formatMoney(sum(members), display);
};

export default function RouteMap({
  payments,
  today,
  display = DEFAULT_DISPLAY_CURRENCY,
  empty = false,
  onCapture,
  onManual,
  onPressMore,
}: RouteMapProps) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));

  // 오늘이 바뀐 렌더에서만 이동을 정함 (첫 표시에는 움직이지 않음). 이전 날은 state로 기억
  const dayKey = today.getTime();
  const [shift, setShift] = useState<{ dayKey: number; value: RouteShift }>({
    dayKey,
    value: { kind: "none" },
  });
  if (shift.dayKey !== dayKey) {
    setShift({
      dayKey,
      value:
        width > 0
          ? routeShift(new Date(shift.dayKey), today, width, reduceMotion)
          : { kind: "none" },
    });
  }

  const layout = useMemo(
    () => (width > 0 ? layoutRoute(payments, { trackWidth: width }) : null),
    [payments, width],
  );

  const endDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + ROUTE_WINDOW_DAYS - 1,
  );
  const count = empty ? 0 : (layout?.totalCount ?? payments.length);

  const summary = useMemo(() => {
    const upcoming = [...payments]
      .filter((p) => p.daysUntil >= 0 && p.daysUntil < ROUTE_WINDOW_DAYS)
      .sort((a, b) => a.daysUntil - b.daysUntil);
    // 방금 추가한 정류장은 다섯 개 안에 없어도 함께 읽음
    const fresh = upcoming.find((p) => p.isNew);
    const read = upcoming.slice(0, 5);
    if (fresh && !read.includes(fresh)) read.push(fresh);
    const stops = read.map(
      (p) =>
        (p.isNew ? `${t("home.route.new")}, ` : "") +
        (p.daysUntil === 0
          ? t("home.route.a11yToday", { name: p.name, amount: formatMoney(p.price, p.currency) })
          : t("home.route.a11yIn", {
              name: p.name,
              days: String(p.daysUntil),
              amount: formatMoney(p.price, p.currency),
            })),
    );
    return [t("home.route.a11ySummary", { count: String(upcoming.length) }), ...stops].join(" ");
  }, [payments, t]);

  return (
    <DisplayCurrencyContext.Provider value={display}>
      <View className="mx-4 p-4 rounded-panel bg-surface">
        {/* 머리 줄 */}
        <View className="flex-row items-center justify-between">
          <Text className="type-footnote-medium text-ink-2" numberOfLines={1}>
            {t("home.route.title", { days: String(ROUTE_WINDOW_DAYS) })}
          </Text>
          <Text className="type-footnote-medium text-brand-ink">
            {t("home.route.stops", { count: String(count) })}
          </Text>
        </View>

        <View
          className="mt-2"
          onLayout={onLayout}
          accessible
          accessibilityLabel={empty ? t("home.route.a11yEmpty") : summary}
        >
          {width > 0 ? (
            empty ? (
              <EmptyTrack width={width} todayLabel={t("home.route.today")} />
            ) : (
              layout && (
                <Track
                  width={width}
                  origin={layout.origin}
                  stops={layout.stops}
                  dayKey={dayKey}
                  shift={shift.value}
                  reduceMotion={reduceMotion}
                />
              )
            )
          ) : (
            <View style={{ height: empty ? EMPTY_TRACK_HEIGHT : TRACK_HEIGHT }} />
          )}
        </View>

        {width > 0 ? (
          <Scale
            width={width}
            endLabel={t("home.route.endDate", {
              month: String(endDate.getMonth() + 1),
              day: String(endDate.getDate()),
            })}
            dayLabel={(d) => t("home.route.scaleDay", { days: String(d) })}
          />
        ) : (
          <View className="mt-2 h-5" />
        )}

        {!empty && layout && layout.moreCount > 0 ? (
          <Pressable
            onPress={onPressMore}
            accessibilityRole="link"
            accessibilityLabel={t("home.route.a11yMore", { count: String(layout.moreCount) })}
            hitSlop={12}
            className="self-end mt-2 active:opacity-60"
          >
            <Text className="type-footnote-medium text-brand-ink">
              {t("home.route.more", { count: String(layout.moreCount) })}
            </Text>
          </Pressable>
        ) : null}

        {empty ? (
          <View className="mt-2">
            <Text className="type-headline text-ink">{t("home.route.emptyTitle")}</Text>
            <Text className="type-callout text-ink-2 mt-1">{t("home.route.emptySubtitle")}</Text>
            <View className="flex-row gap-2 mt-4">
              <Button className="flex-1" label={t("home.capture")} onPress={() => onCapture?.()} />
              <Button
                className="flex-1"
                variant="outline"
                label={t("home.manual")}
                onPress={() => onManual?.()}
              />
            </View>
          </View>
        ) : null}
      </View>
    </DisplayCurrencyContext.Provider>
  );
}

// ─── 트랙 ────────────────────────────────────────────────────────────────

function Ticks({ width, centerY }: { width: number; centerY: number }) {
  return (
    <>
      {TICK_DAYS.map((d) => (
        <View
          key={d}
          className="absolute bg-ink-3"
          style={{
            left: stopX(d, width) - 0.75,
            width: 1.5,
            top: centerY - TICK_HEIGHT / 2,
            height: TICK_HEIGHT,
          }}
        />
      ))}
    </>
  );
}

function Track<P extends RouteMapPayment>({
  width,
  origin,
  stops,
  dayKey,
  shift,
  reduceMotion,
}: {
  width: number;
  origin: RouteOrigin<P>;
  stops: RouteStopModel<P>[];
  /** 오늘(0시)의 시각. 바뀌면 정류장 층을 새로 그려 들어오는 애니메이션을 돌림 */
  dayKey: number;
  shift: RouteShift;
  reduceMotion: boolean;
}) {
  const { t } = useTranslation();
  const tokens = useTokenColors();
  const x0 = stopX(0, width);
  const lineEnd = stopX(ROUTE_WINDOW_DAYS, width) + LINE / 2;

  return (
    <View style={{ height: TRACK_HEIGHT }} importantForAccessibility="no-hide-descendants">
      {/* 민트 노선 (둥근 끝) */}
      <View
        className="absolute bg-route rounded-full"
        style={{ left: x0, width: lineEnd - x0, top: MID - LINE / 2, height: LINE }}
      />
      <Ticks width={width} centerY={MID} />

      {/* 정류장: 원판 → 줄기 → 라벨. 선·눈금·오늘 점은 그대로 두고 이 층만 날짜에 따라 움직임 */}
      <View style={styles.clip} pointerEvents="box-none">
        <Animated.View
          key={dayKey}
          style={[styles.stops, { width }]}
          pointerEvents="box-none"
          entering={
            shift.kind === "slide"
              ? slideIn(shift.dx)
              : shift.kind === "fade"
                ? FadeIn.duration(SHIFT_DURATION)
                : undefined
          }
          // 사라지는 층의 exiting은 그 층이 마지막으로 그려질 때의 값이 쓰이므로, 동작 줄이기에서는 늘 걸어 둠
          // (그래야 다음 날 바뀔 때 어제 층이 사라지며 교차 페이드가 됨. 미끄러질 때는 어제 층을 바로 치움)
          exiting={reduceMotion ? FadeOut.duration(SHIFT_DURATION) : undefined}
        >
          {stops.map((stop) => (
            <StopView key={stop.members.map((m) => m.id).join("|")} stop={stop} width={width} />
          ))}
        </Animated.View>
      </View>

      {/* 오늘 점 (오늘·내일 결제가 있으면 링을 두르고 큰 라벨) */}
      <OriginView origin={origin} x={x0} width={width} subGray={tokens.subGray} />
      <Text
        {...FIXED}
        className="absolute type-caption text-ink-2 text-center"
        style={{
          left: x0 - 20,
          width: 40,
          top: MID + (origin.members.length ? ORIGIN_SIZE : TODAY_SIZE) / 2 + 4,
        }}
      >
        {t("home.route.today")}
      </Text>
    </View>
  );
}

function OriginView<P extends RouteMapPayment>({
  origin,
  x,
  width,
  subGray,
}: {
  origin: RouteOrigin<P>;
  x: number;
  width: number;
  subGray: string;
}) {
  const { t } = useTranslation();
  const { members } = origin;
  if (!members.length) {
    return (
      <View className="absolute" style={{ left: x - TODAY_SIZE / 2, top: MID - TODAY_SIZE / 2 }}>
        <TodayDot />
      </View>
    );
  }
  const changed = members.some((m) => m.changed);
  const isNew = members.some((m) => m.isNew);
  const size = discSize({ kind: "origin", changed, isNew });
  const headline = origin.isToday
    ? t("home.route.todayPayment")
    : t("home.route.dDay", { days: "1" });
  return (
    <>
      <View className="absolute" style={{ left: x - size / 2, top: MID - size / 2 }}>
        <StopDisc
          kind="origin"
          colors={colorsOf(members, subGray)}
          changed={changed}
          isNew={isNew}
        />
      </View>
      <Stem x={x} top={MID - NEAR_GAP} height={NEAR_GAP - size / 2} />
      <NearLabel
        left={Math.max(0, x - STOP_SIZE / 2)}
        width={width - Math.max(0, x - STOP_SIZE / 2)}
        top={MID - NEAR_GAP - NEAR_LABEL_HEIGHT}
        headline={headline}
        members={members}
        changed={changed}
        isNew={isNew}
      />
    </>
  );
}

function StopView<P extends RouteMapPayment>({
  stop,
  width,
}: {
  stop: RouteStopModel<P>;
  width: number;
}) {
  const tokens = useTokenColors();
  const { t } = useTranslation();
  const sumLabel = useSumLabel();
  const changed = stop.members.some((m) => m.changed);
  const isNew = stop.members.some((m) => m.isNew);
  const kind = stop.kind === "dot" ? "dot" : "stop";
  const size = discSize({ kind, changed, isNew });
  const colors = colorsOf(stop.members, tokens.subGray);

  const disc = (
    <View className="absolute" style={{ left: stop.x - size / 2, top: MID - size / 2 }}>
      <StopDisc kind={kind} colors={colors} changed={changed} isNew={isNew} />
    </View>
  );
  if (stop.kind === "dot" || !stop.side) return disc;

  const above = stop.side === "above";
  const left = stop.labelLeft ?? 0;
  const labelWidth = stop.labelWidth ?? 150;

  if (stop.kind === "near" || stop.kind === "cluster") {
    const { min, max } = dayRange(stop.members);
    const headline =
      max === 0
        ? t("home.route.todayPayment")
        : min === max
          ? t("home.route.dDay", { days: String(min) })
          : t("home.route.dRange", { min: String(min), max: String(max) });
    const half = size / 2;
    return (
      <>
        {disc}
        <Stem x={stop.x} top={above ? MID - NEAR_GAP : MID + half} height={NEAR_GAP - half} />
        <NearLabel
          left={left}
          // 겹침 판단은 고정 폭(150)으로 하되, 글자는 트랙 끝까지 써서 금액이 잘리지 않게 함
          width={Math.max(labelWidth, width - left)}
          top={above ? MID - NEAR_GAP - NEAR_LABEL_HEIGHT : MID + NEAR_GAP}
          headline={headline}
          members={stop.members}
          changed={changed}
          isNew={isNew}
        />
      </>
    );
  }

  const top = above ? MID - FAR_GAP - FAR_LABEL_HEIGHT : MID + FAR_GAP;

  if (stop.kind === "clusterCompact") {
    const { min, max } = dayRange(stop.members);
    return (
      <>
        {disc}
        <Text
          {...FIXED}
          numberOfLines={1}
          // 고정 폭(190)을 넘으면 금액이 잘리지 않도록 살짝 줄임
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          className="absolute type-caption text-ink-2"
          style={{ left, width: labelWidth, top }}
        >
          <Text className="type-caption-strong text-countdown-ink">
            {t("home.route.dRange", { min: String(min), max: String(max) })}
          </Text>{" "}
          {t("home.route.groupDetail", {
            name: shortName(stop.members[0].name),
            count: String(stop.members.length - 1),
            amount: sumLabel(stop.members),
          })}
          {isNew ? (
            <Text className="type-caption-strong text-brand-ink">
              {" · "}
              {t("home.route.new")}
            </Text>
          ) : null}
        </Text>
      </>
    );
  }

  // far: 짧은 이름을 정류장 가운데에 (트랙 끝에서는 안쪽으로 밀린 상자 가운데)
  const center = left + labelWidth / 2;
  if (isNew) {
    // 새 정류장: 이름 + brand-ink "새 정류장". 보통은 이름 바깥쪽(선에서 먼 쪽)에 한 줄 더, 막히면 이름 옆
    const caption = (
      <Text {...FIXED} className="type-caption-strong text-brand-ink">
        {t("home.route.new")}
      </Text>
    );
    const name = shortName(stop.members[0].name);
    if (stop.newInline) {
      return (
        <>
          {disc}
          <Text
            {...FIXED}
            numberOfLines={1}
            className="absolute type-caption text-ink-2 text-center"
            style={{
              left: center - Math.max(FAR_BOX, labelWidth) / 2,
              width: Math.max(FAR_BOX, labelWidth),
              top,
            }}
          >
            {name} {caption}
          </Text>
        </>
      );
    }
    return (
      <>
        {disc}
        <View
          className="absolute items-center"
          style={{
            left: center - FAR_BOX / 2,
            width: FAR_BOX,
            top: above ? top - FAR_LABEL_HEIGHT : top,
          }}
        >
          {above ? caption : null}
          <Text {...FIXED} numberOfLines={1} className="type-caption text-ink-2">
            {name}
          </Text>
          {above ? null : caption}
        </View>
      </>
    );
  }
  return (
    <>
      {disc}
      <Text
        {...FIXED}
        numberOfLines={1}
        className="absolute type-caption text-ink-2 text-center"
        style={{ left: center - FAR_BOX / 2, width: FAR_BOX, top }}
      >
        {shortName(stop.members[0].name)}
      </Text>
    </>
  );
}

function NearLabel({
  left,
  width,
  top,
  headline,
  members,
  changed,
  isNew = false,
}: {
  left: number;
  width: number;
  top: number;
  headline: string;
  members: RouteMapPayment[];
  changed: boolean;
  isNew?: boolean;
}) {
  const { t } = useTranslation();
  const sumLabel = useSumLabel();
  const [first] = members;
  const detail =
    members.length > 1
      ? t("home.route.groupDetail", {
          name: first.name,
          count: String(members.length - 1),
          amount: sumLabel(members),
        })
      : t("home.route.nameAmount", {
          name: first.name,
          amount: formatMoney(first.price, first.currency),
        });

  return (
    <View className="absolute" style={{ left, width, top, height: NEAR_LABEL_HEIGHT }}>
      <View className="flex-row items-center gap-2 h-[26px]">
        <Text {...FIXED} className="type-countdown text-countdown-ink" numberOfLines={1}>
          {headline}
        </Text>
        {members.length > 1 ? (
          <CountBadge text={t("home.route.badge", { count: String(members.length - 1) })} />
        ) : null}
        {changed ? (
          <Text {...FIXED} className="type-caption-strong text-changed-ink mt-1">
            {t("home.route.changed")}
          </Text>
        ) : null}
        {isNew ? (
          <Text {...FIXED} className="type-caption-strong text-brand-ink mt-1">
            {t("home.route.new")}
          </Text>
        ) : null}
      </View>
      <Text
        {...FIXED}
        className="type-caption-strong text-ink"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {detail}
      </Text>
    </View>
  );
}

// ─── 비어 있을 때: 오늘에서 시작하는 점선 노선 ─────────────────────────────

function EmptyTrack({ width, todayLabel }: { width: number; todayLabel: string }) {
  const tokens = useTokenColors();
  const x0 = stopX(0, width);
  const end = stopX(ROUTE_WINDOW_DAYS, width);
  const cy = TODAY_SIZE / 2;
  return (
    <View style={{ height: EMPTY_TRACK_HEIGHT }} importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={TODAY_SIZE} style={{ position: "absolute", top: 0, left: 0 }}>
        <Line
          x1={x0 + TODAY_SIZE / 2 + 4}
          y1={cy}
          x2={end}
          y2={cy}
          stroke={tokens.route}
          strokeWidth={4}
          strokeDasharray="8 6"
        />
      </Svg>
      <Ticks width={width} centerY={cy} />
      <View className="absolute" style={{ left: x0 - TODAY_SIZE / 2, top: 0 }}>
        <TodayDot />
      </View>
      <Text
        {...FIXED}
        className="absolute type-caption text-ink-2 text-center"
        style={{ left: x0 - 20, width: 40, top: TODAY_SIZE + 4 }}
      >
        {todayLabel}
      </Text>
    </View>
  );
}

// ─── 눈금 줄: "7일 14일 21일" + 30일째 날짜 ─────────────────────────────────

function Scale({
  width,
  endLabel,
  dayLabel,
}: {
  width: number;
  endLabel: string;
  dayLabel: (days: number) => string;
}) {
  const x0 = stopX(0, width);
  const end = stopX(ROUTE_WINDOW_DAYS, width);
  return (
    <View className="mt-2 h-5" importantForAccessibility="no-hide-descendants">
      <View
        className="absolute h-px bg-separator"
        style={{ left: x0, width: end - x0 + 0.5, top: 0 }}
      />
      {TICK_DAYS.map((d) => (
        <View
          key={d}
          className="absolute w-px h-1 bg-separator"
          style={{ left: stopX(d, width) - 0.5, top: 0 }}
        />
      ))}
      {TICK_DAYS.slice(0, -1).map((d) => (
        <Text
          key={d}
          {...FIXED}
          className="absolute type-tab text-ink-2 text-center"
          style={{ left: stopX(d, width) - 24, width: 48, top: 6 }}
        >
          {dayLabel(d)}
        </Text>
      ))}
      <Text
        {...FIXED}
        className="absolute type-caption text-ink-2 text-right"
        style={{ left: end + 2 - 64, width: 64, top: 6 }}
      >
        {endLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // 카드 안쪽 여백까지 넓힌 자르기 상자: 오른쪽 끝 이름이 여백으로 조금 넘쳐도 잘리지 않음
  clip: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: -CARD_PADDING,
    right: -CARD_PADDING,
    overflow: "hidden",
  },
  stops: { position: "absolute", top: 0, bottom: 0, left: CARD_PADDING },
});
