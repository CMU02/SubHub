// 결제 달력 카드 (DESIGN.md "Payment Calendar")
// - 결제일은 구독 색을 옅게 섞은 둥근 사각형. 같은 날 여러 개면 홈 블록처럼 색 층으로 나눔
// - 오늘은 민트 사각형. 오늘 결제가 있으면 숫자 아래 점
// - 고른 날은 ink 테두리. 다른 날을 누르면 테두리가 그 날로 옮겨 감
// - 지난 날 숫자는 흐리게, 앞뒤 달의 날짜는 비워 둠
import { Button as HeroButton } from "heroui-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { EASE, MOTION } from "../constants/motion";
import { startOfDay } from "../domain/billing";
import { blockTint } from "../domain/homeBlocks";
import {
  buildMonthGrid,
  type CalendarPayment,
  dayKey,
  dayLayers,
  isSameDay,
} from "../domain/upcoming";
import { useReduceMotion } from "../hooks/useReduceMotion";
import { useTranslation } from "../hooks/useTranslation";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

interface MonthCalendarProps {
  /** 보고 있는 달 (그 달 아무 날짜) */
  month: Date;
  today: Date;
  /** 고른 날. 없으면 null */
  selected: Date | null;
  /** 그 달의 결제를 날짜 키(dayKey)로 묶은 것 */
  paymentsByDay: ReadonlyMap<string, readonly CalendarPayment[]>;
  onSelect: (date: Date) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

const TILE = 40;
/** 줄 높이 = 누르는 높이 (Android는 48dp 이상) */
const ROW = IS_ANDROID ? 48 : 46;
const TILE_TOP = (ROW - TILE) / 2;

// 고정 칸 안에 그리므로 글자 크기 확대를 따르지 않음 (내용은 칸마다 접근성 라벨로 읽음)
const FIXED = { allowFontScaling: false } as const;

export default function MonthCalendar({
  month,
  today,
  selected,
  paymentsByDay,
  onSelect,
  onPrevMonth,
  onNextMonth,
}: MonthCalendarProps) {
  const { t } = useTranslation();
  const { ink } = useTokenColors();
  const base = startOfDay(today);
  const weeks = useMemo(() => buildMonthGrid(month), [month]);
  const weekdays = t("upcomingPayments.weekdaysShort").split(",");
  const monthNames = t("home.monthNames").split(",");
  const [width, setWidth] = useState(0);
  const selectedIndex = selected
    ? weeks.flat().findIndex((d) => d.inMonth && isSameDay(d.date, selected))
    : -1;

  return (
    <View className="mx-4 pb-3 rounded-panel bg-surface">
      {/* 머리 줄: "2026년 11월" + ‹ › */}
      <View className="h-12 pt-1 flex-row items-center pl-4 pr-1">
        <Text
          className="type-headline text-ink flex-1"
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          accessibilityRole="header"
        >
          {t("upcomingPayments.monthTitle", {
            year: String(month.getFullYear()),
            month: String(month.getMonth() + 1),
            monthName: monthNames[month.getMonth()] ?? "",
          })}
        </Text>
        <NavButton label={t("upcomingPayments.prevMonth")} onPress={onPrevMonth}>
          <ChevronLeft size={22} strokeWidth={2} color={ink} />
        </NavButton>
        <NavButton label={t("upcomingPayments.nextMonth")} onPress={onNextMonth}>
          <ChevronRight size={22} strokeWidth={2} color={ink} />
        </NavButton>
      </View>

      {/* 요일 줄 */}
      <View
        className="flex-row px-2 mt-1.5 mb-1"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {weekdays.map((w, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 요일 7칸은 위치가 고정이고, 번역에 따라 이름이 겹칠 수 있음
          <Text key={i} {...FIXED} className="flex-1 type-caption text-ink-2 text-center">
            {w}
          </Text>
        ))}
      </View>

      {/* 날짜 칸 */}
      <View className="px-2">
        <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {weeks.map((week) => (
            <View key={dayKey(week[0].date)} className="flex-row" style={{ height: ROW }}>
              {week.map(({ date, inMonth }) =>
                inMonth ? (
                  <DayCell
                    key={dayKey(date)}
                    date={date}
                    today={base}
                    selected={selected != null && isSameDay(date, selected)}
                    payments={paymentsByDay.get(dayKey(date)) ?? []}
                    onPress={() => onSelect(date)}
                  />
                ) : (
                  <View key={dayKey(date)} className="flex-1" />
                ),
              )}
            </View>
          ))}
          {/* 달이 바뀌면 새로 그려 이전 달의 테두리가 남지 않게 함 */}
          <SelectionRing key={dayKey(weeks[1][0].date)} index={selectedIndex} cell={width / 7} />
        </View>
      </View>
    </View>
  );
}

function NavButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <HeroButton
      isIconOnly
      variant="ghost"
      onPress={onPress}
      feedbackVariant={IS_ANDROID ? "scale-ripple" : "scale-highlight"}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="size-11 p-0 rounded-circle bg-transparent"
    >
      {children}
    </HeroButton>
  );
}

/** 고른 날의 테두리. 이미 고른 날이 있으면 새 날로 옮겨 가고, 처음 고르거나 풀면 제자리에서 나타나고 사라짐 */
function SelectionRing({ index, cell }: { index: number; cell: number }) {
  const reduceMotion = useReduceMotion();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const shown = useSharedValue(0);
  const shownIndex = useRef(-1);

  useEffect(() => {
    const move = { duration: reduceMotion ? 0 : MOTION.tab, easing: EASE };
    if (index >= 0 && cell > 0) {
      const left = (index % 7) * cell + (cell - TILE) / 2;
      const top = Math.floor(index / 7) * ROW + TILE_TOP;
      // 폭만 바뀌었으면(회전·화면 나누기) 바로 맞춤
      const slide = shownIndex.current >= 0 && shownIndex.current !== index;
      x.set(slide ? withTiming(left, move) : left);
      y.set(slide ? withTiming(top, move) : top);
    }
    shownIndex.current = cell > 0 ? index : -1;
    shown.set(withTiming(shownIndex.current >= 0 ? 1 : 0, move));
  }, [index, cell, reduceMotion, x, y, shown]);

  const style = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      className="absolute top-0 left-0 rounded-tile border-2 border-ink"
      style={[{ width: TILE, height: TILE }, style]}
    />
  );
}

function DayCell({
  date,
  today,
  selected,
  payments,
  onPress,
}: {
  date: Date;
  today: Date;
  selected: boolean;
  payments: readonly CalendarPayment[];
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const isToday = isSameDay(date, today);
  const count = payments.length;
  const numeral = isToday
    ? "text-on-brand"
    : count === 0 && date < today
      ? "text-ink-3"
      : "text-ink";

  const label = [
    t("upcomingPayments.dayA11y", {
      month: String(date.getMonth() + 1),
      monthName: t("home.monthNames").split(",")[date.getMonth()] ?? "",
      day: String(date.getDate()),
      weekday: t("home.list.weekdays").split(",")[date.getDay()] ?? "",
    }),
    isToday ? t("upcomingPayments.a11yToday") : null,
    count
      ? t(count === 1 ? "upcomingPayments.a11yPaymentsOne" : "upcomingPayments.a11yPayments", {
          count: String(count),
        })
      : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t(selected ? "upcomingPayments.a11yShowAll" : "upcomingPayments.a11yDay")}
      accessibilityState={{ selected }}
      className="flex-1 items-center justify-center active:opacity-60"
    >
      <View className="items-center justify-center" style={{ width: TILE, height: TILE }}>
        {isToday ? (
          <View className="absolute inset-0 rounded-tile bg-brand" />
        ) : count > 0 ? (
          <Layers payments={payments} />
        ) : null}
        <Text {...FIXED} className={`type-callout-strong ${numeral}`}>
          {date.getDate()}
        </Text>
        {isToday && count > 0 ? (
          <View className="absolute bottom-1 size-1 rounded-full bg-on-brand" />
        ) : null}
      </View>
    </Pressable>
  );
}

/** 결제일 칸의 바탕: 결제마다 한 층 (위가 큰 금액) */
function Layers({ payments }: { payments: readonly CalendarPayment[] }) {
  const { blockGround } = useTokenColors();
  return (
    <View className="absolute inset-0 rounded-tile overflow-hidden">
      {dayLayers(payments).map((color, i) => (
        <View
          // biome-ignore lint/suspicious/noArrayIndexKey: 위치가 곧 층
          key={i}
          className={color ? "flex-1" : "flex-1 bg-control-fill"}
          // 구독 색은 사용자 데이터라 인라인 style로 칠함
          style={color ? { backgroundColor: blockTint(color, blockGround, false) } : undefined}
        />
      ))}
    </View>
  );
}
