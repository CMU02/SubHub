// 결제 예정 달력 카드 (DESIGN.md "Upcoming Calendar and Stop Card", Selection → Calendar)
// - 머리: "2026년 11월" + ‹ › 달 이동, 요일 줄, 앞뒤 달 날짜는 흐리게(결제 점 없이)
// - 오늘: 1px brand-ink 링 / 선택한 날: ink 원판 + 반전 숫자
// - 결제일: 숫자 아래 구독 색 점 (3개까지, 넘으면 "+n"). 지난 날·지난 결제일은 흐리게(속 빈 ink-3 링)
// - 선택한 주: 앞으로 올 결제일을 4pt 민트 구간으로 잇고(오늘이 그 주면 오늘 링에서 시작) 결제일에 작은 정류장 링
// 칸 배치·구간 계산은 domain/upcoming.ts가 정하고 여기서는 그 결과만 그림
import { useMemo } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { Button as HeroButton } from "heroui-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import {
  buildMonthGrid,
  dayKey,
  isSameDay,
  selectedWeekRoute,
  type CalendarDay,
  type CalendarPayment,
} from "../../domain/upcoming";
import { startOfDay } from "../../domain/billing";
import { useTranslation } from "../../hooks/useTranslation";
import { DOT_SIZE, StopDisc } from "./RouteStop";
import { useTokenColors } from "./useTokenColors";

interface MonthCalendarProps {
  /** 보고 있는 달 (그 달 아무 날짜) */
  month: Date;
  today: Date;
  selected: Date;
  /** 그 달의 결제를 날짜 키(dayKey)로 묶은 것 */
  paymentsByDay: ReadonlyMap<string, readonly CalendarPayment[]>;
  onSelect: (date: Date) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

// 칸 치수 (Figma: 줄 간격 48, 숫자 가운데 15, 점 가운데 34.5, 원판·링 44는 칸 가운데)
const CELL_HEIGHT = 48;
const DISC = 44;
const NUMERAL_TOP = 4;
const DOT_CENTER = 34.5;
const SEGMENT = 4;
const MAX_DOTS = 3;

// 고정 칸 안에 그리므로 글자 크기 확대를 따르지 않음 (내용은 칸마다 접근성 라벨로 읽음)
const FIXED = { allowFontScaling: false } as const;

const colorsOf = (payments: readonly CalendarPayment[], subGray: string): string[] => {
  if (payments.length <= 1) return [payments[0]?.color ?? subGray];
  return [payments[0].color, payments.length >= 3 ? subGray : payments[1].color];
};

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
  const tokens = useTokenColors();
  const base = startOfDay(today);
  const weeks = useMemo(() => buildMonthGrid(month), [month]);
  const weekdays = t("upcomingPayments.weekdaysShort").split(",");
  const monthNames = t("home.monthNames").split(",");
  const icon = tokens.ink;

  return (
    <View className="mx-4 pt-3 pb-2 rounded-panel bg-surface">
      {/* 머리 줄: "2026년 11월" + ‹ › */}
      <View className="h-7 flex-row items-center pl-4 pr-1.5">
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
          <ChevronLeft size={24} strokeWidth={2} color={icon} />
        </NavButton>
        <NavButton label={t("upcomingPayments.nextMonth")} onPress={onNextMonth}>
          <ChevronRight size={24} strokeWidth={2} color={icon} />
        </NavButton>
      </View>

      {/* 요일 줄 */}
      <View className="flex-row px-1 mt-3" importantForAccessibility="no-hide-descendants">
        {weekdays.map((w, i) => (
          <Text key={i} {...FIXED} className="flex-1 type-caption text-ink-2 text-center">
            {w}
          </Text>
        ))}
      </View>

      {/* 날짜 칸 */}
      <View className="px-1 mt-1">
        {weeks.map((week) => {
          const inSelectedWeek = week.some((d) => isSameDay(d.date, selected));
          const route = inSelectedWeek ? selectedWeekRoute(week, paymentsByDay, base) : null;
          return (
            <View key={dayKey(week[0].date)} className="flex-row" style={{ height: CELL_HEIGHT }}>
              {route && route.endCol > route.startCol ? (
                <View
                  className="absolute bg-route rounded-full"
                  style={{
                    top: DOT_CENTER - SEGMENT / 2,
                    height: SEGMENT,
                    left: `${((route.startCol + 0.5) / 7) * 100}%`,
                    right: `${((6 - route.endCol + 0.5) / 7) * 100}%`,
                    // 오늘 링에서 시작할 때는 링 바깥에서 출발
                    marginLeft: route.fromToday ? DISC / 2 : 0,
                  }}
                />
              ) : null}
              {week.map((day, col) => (
                <DayCell
                  key={dayKey(day.date)}
                  day={day}
                  today={base}
                  selected={isSameDay(day.date, selected)}
                  payments={day.inMonth ? (paymentsByDay.get(dayKey(day.date)) ?? []) : []}
                  isStop={route?.stopCols.includes(col) ?? false}
                  onPress={() => onSelect(day.date)}
                  weekdayName={(i) => t("home.list.weekdays").split(",")[i] ?? ""}
                />
              ))}
            </View>
          );
        })}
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
      feedbackVariant={Platform.OS === "android" ? "scale-ripple" : "scale-highlight"}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="size-11 -my-2 p-0 rounded-circle bg-transparent"
    >
      {children}
    </HeroButton>
  );
}

function DayCell({
  day,
  today,
  selected,
  payments,
  isStop,
  onPress,
  weekdayName,
}: {
  day: CalendarDay;
  today: Date;
  selected: boolean;
  payments: readonly CalendarPayment[];
  isStop: boolean;
  onPress: () => void;
  weekdayName: (index: number) => string;
}) {
  const { t } = useTranslation();
  const tokens = useTokenColors();
  const { date, inMonth } = day;
  const isToday = inMonth && isSameDay(date, today);
  const isPast = date < today;
  const count = payments.length;

  // 숫자 색: 선택(반전) > 오늘(brand-ink) > 앞뒤 달·지난 날(ink-3) > 앞으로(ink)
  const numeral = selected
    ? "text-inverse-ink"
    : isToday
      ? "text-brand-ink"
      : !inMonth || isPast
        ? "text-ink-3"
        : "text-ink";

  const monthNames = t("home.monthNames").split(",");
  const a11y = [
    t("upcomingPayments.dayA11y", {
      month: String(date.getMonth() + 1),
      monthName: monthNames[date.getMonth()] ?? "",
      day: String(date.getDate()),
      weekday: weekdayName(date.getDay()),
    }),
    count
      ? t(count === 1 ? "upcomingPayments.a11yPaymentsOne" : "upcomingPayments.a11yPayments", {
          count: String(count),
        })
      : null,
    isToday ? t("upcomingPayments.a11yToday") : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ selected }}
      className="flex-1 items-center"
      style={{ height: CELL_HEIGHT }}
    >
      {selected ? (
        <View
          className="absolute rounded-full bg-ink"
          style={{ width: DISC, height: DISC, top: (CELL_HEIGHT - DISC) / 2 }}
        />
      ) : isToday ? (
        <View
          className="absolute rounded-full border border-brand-ink"
          style={{ width: DISC, height: DISC, top: (CELL_HEIGHT - DISC) / 2 }}
        />
      ) : null}

      <Text {...FIXED} className={`type-body ${numeral}`} style={{ marginTop: NUMERAL_TOP }}>
        {date.getDate()}
      </Text>

      {count > 0 ? (
        isStop ? (
          // 선택한 주의 앞으로 올 결제일: 노선 구간 위의 작은 정류장 링
          <View className="absolute" style={{ top: DOT_CENTER - DOT_SIZE / 2 }}>
            <StopDisc kind="dot" colors={colorsOf(payments, tokens.subGray)} />
          </View>
        ) : (
          <Dots payments={payments} past={isPast} onDisc={selected} />
        )
      ) : null}
    </Pressable>
  );
}

/** 결제 점: 앞으로 올 결제는 구독 색 점, 지난 결제는 속 빈 ink-3 링. 3개를 넘으면 "+n" */
function Dots({
  payments,
  past,
  onDisc,
}: {
  payments: readonly CalendarPayment[];
  past: boolean;
  onDisc: boolean;
}) {
  const { t } = useTranslation();
  const shown = payments.slice(0, MAX_DOTS);
  const more = payments.length - shown.length;
  return (
    <View
      className="absolute flex-row items-center gap-0.5"
      style={{ top: DOT_CENTER - 8, height: 16 }}
    >
      {shown.map((p) =>
        past ? (
          // 원판 위에서는 대비를 위해 반전 색 링
          <View
            key={p.id}
            className={`size-[7px] rounded-full border-[1.5px] ${onDisc ? "border-inverse-ink" : "border-ink-3"}`}
          />
        ) : (
          // 구독 색은 사용자 데이터라 인라인 style로 칠함
          <View key={p.id} className="size-1.5 rounded-full" style={{ backgroundColor: p.color }} />
        ),
      )}
      {more > 0 ? (
        <Text
          {...FIXED}
          className={`type-caption-strong ${onDisc ? "text-inverse-ink" : "text-ink-2"}`}
        >
          {t("home.route.badge", { count: String(more) })}
        </Text>
      ) : null}
    </View>
  );
}
