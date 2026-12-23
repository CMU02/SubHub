// 결제 예정 (DESIGN.md Layout → Tab screens, Components → Payment Calendar)
// 큰 제목 → 요약 줄(보고 있는 달을 따름) → 달력 카드 → 남은 결제 목록 (날을 고르면 그날 결제) → 결제 알림 행
import { useScrollToTop } from "@react-navigation/native";
import { useEffect, useRef } from "react";
import { Platform, ScrollView, type ScrollViewInstance, Text, View } from "react-native";
import Animated, {
  FadeIn,
  LayoutAnimationConfig,
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AddFlowOverlays, { FAB_CLEARANCE } from "../../components/AddFlowOverlays";
import Button from "../../components/Button";
import InlineTitleBar from "../../components/InlineTitleBar";
import ListGroup from "../../components/ListGroup";
import MonthCalendar from "../../components/MonthCalendar";
import ReminderRow from "../../components/ReminderRow";
import SectionHeader from "../../components/SectionHeader";
import SubscriptionRow from "../../components/SubscriptionRow";
import TabHeader from "../../components/TabHeader";
import { MOTION } from "../../constants/motion";
import { type DisplayCurrency, formatMoney } from "../../domain/money";
import { type CalendarPayment, dayKey, type MonthSummary } from "../../domain/upcoming";
import type { AddSubscriptionFlow } from "../../hooks/useAddSubscriptionFlow";
import { useTranslation } from "../../hooks/useTranslation";
import { useBottomContentPadding } from "../../navigations/tabBarInset";
import { billingWhenLabel } from "../../utils/billingLabel";
import { countKey } from "../../utils/countKey";
import { dateParams, ddayLabel } from "../../utils/dayLabel";
import { spokenMoney } from "../../utils/subscriptionLabels";
import { templateParts } from "../../utils/templateParts";
import type { ReminderState } from "./useReminder";

const IS_ANDROID = Platform.OS === "android";

// 개발 빌드에서 맨 아래로 스크롤해 보는 확인용 플래그
const DEV_SCROLL_TO_END: boolean = __DEV__ ? require("./devSample").DEV_SCROLL_TO_END : false;

type T = (key: string, params?: Record<string, string>) => string;

const LIST_KEY = {
  current: "upcomingPayments.listCurrent",
  future: "upcomingPayments.listFuture",
  past: "upcomingPayments.listPast",
} as const;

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

/** "11월 25일 · D-2". 날을 고르면 날짜는 제목에 있으므로 "매월 25일 · D-2" */
const rowDetail = (p: CalendarPayment, dayChosen: boolean, t: T): string => {
  const dday = p.daysUntil < 0 ? t("upcomingPayments.statusPast") : ddayLabel(p.daysUntil, t);
  return dayChosen
    ? t("upcomingPayments.detail", { when: billingWhenLabel(p.subscription, t), status: dday })
    : t("home.blocks.daysLeft", { date: t("detail.dateShort", dateParams(p.date, t)), dday });
};

interface UpcomingPaymentsScreenProps {
  month: Date;
  today: Date;
  /** 고른 날. null이면 그 달의 (남은) 결제를 모두 보여 줌 */
  selected: Date | null;
  paymentsByDay: ReadonlyMap<string, readonly CalendarPayment[]>;
  /** 목록에 보여 줄 결제 */
  listed: readonly CalendarPayment[];
  /** 그 달에 결제가 (지난 것까지) 있는지 */
  hasPayments: boolean;
  summary: MonthSummary;
  /** 합계·환산 줄의 통화 (설정 → 통화) */
  display: DisplayCurrency;
  ready: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectDay: (date: Date) => void;
  onShowAll: () => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onOpenSubscription: (subscriptionId: string) => void;
  reminder: ReminderState;
  /** Android FAB 메뉴 (iOS 추가 버튼은 하단 탭에 있음) */
  add: AddSubscriptionFlow;
  onLongPressTitle?: () => void;
}

export default function UpcomingPaymentsScreen({
  month,
  today,
  selected,
  paymentsByDay,
  listed,
  hasPayments,
  summary,
  display,
  ready,
  error,
  onRetry,
  onSelectDay,
  onShowAll,
  onPrevMonth,
  onNextMonth,
  onOpenSubscription,
  reminder,
  add,
  onLongPressTitle,
}: UpcomingPaymentsScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomPadding = useBottomContentPadding(FAB_CLEARANCE);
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

  const countText = (count: number) =>
    t(countKey("upcomingPayments.count", count), {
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

  const emptyLabel = selected
    ? t("upcomingPayments.emptyDay")
    : summary.period === "current" && hasPayments
      ? t("upcomingPayments.emptyDone")
      : t("upcomingPayments.emptyMonth", { month: monthName });

  const rows = listed.map((p) => {
    const detail = rowDetail(p, selected != null, t);
    const amount = formatMoney(p.price, p.currency);
    // 원래 통화가 표시 통화와 같거나 환율이 없으면 환산 줄을 숨김
    const converted =
      p.currency.toUpperCase() === display || p.amount == null
        ? undefined
        : t("home.list.converted", { amount: formatMoney(p.amount, display) });
    return (
      <SubscriptionRow
        key={p.id}
        name={p.name}
        detail={detail}
        amount={amount}
        converted={converted}
        color={p.color}
        icon={p.subscription.icon}
        onPress={() => onOpenSubscription(p.subscriptionId)}
        accessibilityLabel={[t("home.list.a11yRow", { name: p.name, detail, amount }), converted]
          .filter(Boolean)
          .join(", ")}
      />
    );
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

      <View className="mt-3.5 gap-4">
        <MonthCalendar
          month={month}
          today={today}
          selected={selected}
          paymentsByDay={paymentsByDay}
          onSelect={onSelectDay}
          onPrevMonth={onPrevMonth}
          onNextMonth={onNextMonth}
        />

        {ready && (hasPayments || !error) ? (
          <LayoutAnimationConfig skipEntering>
            {/* 날을 고르거나 달을 넘기면 바뀐 목록이 나타남 */}
            <Animated.View
              key={selected ? dayKey(selected) : `all-${dayKey(month)}`}
              entering={FadeIn.duration(MOTION.tab)}
            >
              <SectionHeader
                title={
                  selected
                    ? t("home.blocks.dateFull", dateParams(selected, t))
                    : t(LIST_KEY[summary.period])
                }
                action={
                  selected
                    ? { label: t("upcomingPayments.showAll"), onPress: onShowAll }
                    : undefined
                }
              />
              {rows.length ? (
                <ListGroup>{rows}</ListGroup>
              ) : (
                <View className="mx-4 min-h-16 px-4 py-2 justify-center rounded-panel bg-surface">
                  <Text className="type-body text-ink-2">{emptyLabel}</Text>
                </View>
              )}
            </Animated.View>
          </LayoutAnimationConfig>
        ) : null}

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
    // 스크롤 끝 여백: 하단 탭 바를 비킴 (Android는 FAB까지)
    paddingBottom: bottomPadding,
  };

  return (
    <View className="flex-1 bg-background">
      {IS_ANDROID ? (
        <>
          <ScrollView
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            // 추가 메뉴가 열려 있는 동안 TalkBack이 뒤 화면으로 빠져나가지 않게
            importantForAccessibility={add.showAddMethodSheet ? "no-hide-descendants" : "auto"}
            contentContainerStyle={contentContainerStyle}
          >
            {content}
          </ScrollView>
          {/* 스크롤된 내용이 상태 표시줄 글자와 겹치지 않도록 바탕색 띠를 덮음 */}
          <View
            className="absolute top-0 left-0 right-0 bg-background"
            style={{ height: insets.top }}
          />
          <AddFlowOverlays add={add} />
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
