// 결제 예정 v2 (DESIGN.md Layout → Tab screens, Components → Upcoming Calendar and Stop Card)
// 큰 제목(iOS) / 탑 앱 바(Android) → 요약 줄(보고 있는 달을 따름) → 달력 카드 → 선택한 날의 정류장 카드 → 결제 알림 행
import { useScrollToTop } from "@react-navigation/native";
import { useEffect, useRef } from "react";
import { Platform, ScrollView, type ScrollViewInstance, Text, View } from "react-native";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "../../components/Button";
import InlineTitleBar from "../../components/InlineTitleBar";
import MonthCalendar from "../../components/MonthCalendar";
import ReminderRow from "../../components/ReminderRow";
import StopCard, { type StopCardRow } from "../../components/StopCard";
import TabHeader from "../../components/TabHeader";
import { daysBetween } from "../../domain/billing";
import { type DisplayCurrency, formatMoney } from "../../domain/money";
import {
  type CalendarPayment,
  type MonthSummary,
  type PaymentStatus,
  paymentStatus,
} from "../../domain/upcoming";
import { useTranslation } from "../../hooks/useTranslation";
import { useBottomContentPadding } from "../../navigations/tabBarInset";
import { billingWhenLabel } from "../../utils/billingLabel";
import { spokenMoney } from "../../utils/subscriptionLabels";
import { templateParts } from "../../utils/templateParts";
import type { ReminderState } from "./useReminder";

const IS_ANDROID = Platform.OS === "android";

// 개발 빌드에서 맨 아래로 스크롤해 보는 확인용 플래그
const DEV_SCROLL_TO_END: boolean = __DEV__ ? require("./devSample").DEV_SCROLL_TO_END : false;

const STATUS_KEY: Record<PaymentStatus, string> = {
  past: "upcomingPayments.statusPast",
  today: "upcomingPayments.statusToday",
  soon: "upcomingPayments.statusSoon",
  later: "upcomingPayments.statusLater",
};

const SUMMARY_KEY = {
  current: "upcomingPayments.summaryCurrent",
  future: "upcomingPayments.summaryFuture",
  past: "upcomingPayments.summaryPast",
} as const;

const SUMMARY_A11Y_KEY = {
  current: "upcomingPayments.summaryA11yCurrent",
  future: "upcomingPayments.summaryA11yFuture",
  past: "upcomingPayments.summaryA11yPast",
} as const;

interface UpcomingPaymentsScreenProps {
  month: Date;
  today: Date;
  selected: Date;
  paymentsByDay: ReadonlyMap<string, readonly CalendarPayment[]>;
  selectedPayments: readonly CalendarPayment[];
  summary: MonthSummary;
  /** 합계·환산 줄의 통화 (설정 → 통화) */
  display: DisplayCurrency;
  ready: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectDay: (date: Date) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onOpenSubscription: (subscriptionId: string) => void;
  reminder: ReminderState;
  onLongPressTitle?: () => void;
}

export default function UpcomingPaymentsScreen({
  month,
  today,
  selected,
  paymentsByDay,
  selectedPayments,
  summary,
  display,
  ready,
  error,
  onRetry,
  onSelectDay,
  onPrevMonth,
  onNextMonth,
  onOpenSubscription,
  reminder,
  onLongPressTitle,
}: UpcomingPaymentsScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomPadding = useBottomContentPadding(16);
  const { t } = useTranslation();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const scrollRef = useRef<ScrollViewInstance>(null);
  const animatedScrollRef = useRef<Animated.ScrollView>(null);
  // 지금 탭을 다시 누르면 맨 위로
  useScrollToTop(IS_ANDROID ? scrollRef : animatedScrollRef);

  useEffect(() => {
    if (DEV_SCROLL_TO_END && ready) {
      const id = setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: false });
        animatedScrollRef.current?.scrollToEnd({ animated: false });
      }, 600);
      return () => clearTimeout(id);
    }
  }, [ready]);

  const title = t("upcomingPayments.title");
  const monthNames = t("home.monthNames").split(",");
  const monthShort = t("upcomingPayments.monthShort").split(",");
  const weekdaysShort = t("upcomingPayments.weekdaysShort").split(",");
  const weekdays = t("home.list.weekdays").split(",");

  const countText = (count: number) =>
    t(count === 1 ? "upcomingPayments.countOne" : "upcomingPayments.count", {
      count: String(count),
    });

  // 요약 줄: "이번 달 남은 결제 ₩12,290 · 2건" / "12월 결제 예정 ₩81,680 · 6건". 금액만 강조
  const monthName = monthNames[month.getMonth()] ?? String(month.getMonth() + 1);
  const summaryParts = ready
    ? templateParts(t(SUMMARY_KEY[summary.period]), {
        month: monthName,
        amount: formatMoney(summary.total, display),
        count: countText(summary.count),
      }).map((part) => (part.param === "amount" ? part : { text: part.text }))
    : undefined;
  const summaryA11y = t(SUMMARY_A11Y_KEY[summary.period], {
    month: monthName,
    amount: spokenMoney(summary.total, display, t),
    count: countText(summary.count),
  });

  // 정류장 카드 머리: 날짜 + D-n(결제가 있는 오늘·앞날만) + n건
  const days = daysBetween(today, selected);
  const hasPayments = selectedPayments.length > 0;
  const countdown =
    hasPayments && days >= 0
      ? days === 0
        ? t("home.route.todayPayment")
        : t("home.route.dDay", { days: String(days) })
      : undefined;
  const dateParams = {
    month: String(selected.getMonth() + 1),
    monthShort: monthShort[selected.getMonth()] ?? "",
    monthName: monthNames[selected.getMonth()] ?? "",
    day: String(selected.getDate()),
  };
  const headerA11y = [
    t("upcomingPayments.dayA11y", { ...dateParams, weekday: weekdays[selected.getDay()] ?? "" }),
    hasPayments && days > 0 ? t("upcomingPayments.a11yInDays", { days: String(days) }) : null,
    hasPayments && days === 0 ? t("home.route.todayPayment") : null,
    hasPayments
      ? t(
          selectedPayments.length === 1
            ? "upcomingPayments.a11yPaymentsOne"
            : "upcomingPayments.a11yPayments",
          { count: String(selectedPayments.length) },
        )
      : t("upcomingPayments.emptyTitle"),
  ]
    .filter(Boolean)
    .join(", ");

  const rows: StopCardRow[] = selectedPayments.map((p) => {
    const detail = t("upcomingPayments.detail", {
      when: billingWhenLabel(p.subscription, t),
      status: t(STATUS_KEY[paymentStatus(p.daysUntil)]),
    });
    const amount = formatMoney(p.price, p.currency);
    // 원래 통화가 표시 통화와 같거나 환율이 없으면 환산 줄을 숨김
    const converted =
      p.currency.toUpperCase() === display || p.amount == null
        ? undefined
        : t("home.list.converted", { amount: formatMoney(p.amount, display) });
    return {
      id: p.id,
      name: p.name,
      detail,
      amount,
      converted,
      color: p.color,
      onPress: () => onOpenSubscription(p.subscriptionId),
      accessibilityLabel: [t("home.list.a11yRow", { name: p.name, detail, amount }), converted]
        .filter(Boolean)
        .join(", "),
    };
  });

  const content = (
    <>
      <TabHeader
        title={title}
        summary={summaryParts}
        summaryA11y={summaryA11y}
        onLongPressTitle={onLongPressTitle}
      />

      {error ? (
        <View className="mx-4 mt-3 p-4 rounded-panel bg-surface gap-3">
          <Text className="type-headline text-ink">{t("home.loadError")}</Text>
          <Button variant="outline" label={t("home.retry")} onPress={onRetry} />
        </View>
      ) : null}

      <View className="ios:mt-3 android:mt-4 gap-3">
        <MonthCalendar
          month={month}
          today={today}
          selected={selected}
          paymentsByDay={paymentsByDay}
          onSelect={onSelectDay}
          onPrevMonth={onPrevMonth}
          onNextMonth={onNextMonth}
        />

        <StopCard
          dateLabel={t("upcomingPayments.dayHeader", {
            ...dateParams,
            weekday: weekdaysShort[selected.getDay()] ?? "",
          })}
          countdown={countdown}
          countLabel={hasPayments ? countText(selectedPayments.length) : undefined}
          headerA11y={headerA11y}
          rows={rows}
          emptyLabel={t("upcomingPayments.emptyTitle")}
        />

        <ReminderRow
          title={t("upcomingPayments.notificationToggle")}
          detail={t("upcomingPayments.reminderDetail")}
          value={reminder.enabled}
          onValueChange={reminder.toggle}
          busy={reminder.busy}
          denied={
            reminder.denied
              ? {
                  message: t("upcomingPayments.deniedNotice"),
                  actionLabel: t("upcomingPayments.openSettings"),
                  onAction: reminder.openSettings,
                }
              : undefined
          }
        />
      </View>
    </>
  );

  const contentContainerStyle = {
    paddingTop: insets.top,
    // 스크롤 끝 여백: 하단 탭 바를 비킴 (Android는 FAB가 없어 + 16)
    paddingBottom: bottomPadding,
  };

  return (
    <View className="flex-1 bg-background">
      {IS_ANDROID ? (
        <>
          <ScrollView
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={contentContainerStyle}
          >
            {content}
          </ScrollView>
          {/* 스크롤된 내용이 상태 표시줄 글자와 겹치지 않도록 바탕색 띠를 덮음 */}
          <View
            className="absolute top-0 left-0 right-0 bg-background"
            style={{ height: insets.top }}
          />
        </>
      ) : (
        <>
          <Animated.ScrollView
            ref={animatedScrollRef}
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="never"
            contentContainerStyle={contentContainerStyle}
            scrollEventThrottle={16}
            onScroll={onScroll}
          >
            {content}
          </Animated.ScrollView>
          {/* 큰 제목이 가려지면 inline 제목, 상태 표시줄 자리는 늘 바탕색 */}
          <InlineTitleBar title={title} topInset={insets.top} scrollY={scrollY} />
        </>
      )}
    </View>
  );
}
