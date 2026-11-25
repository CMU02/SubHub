import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addMonths,
  dayKey,
  defaultSelectedDate,
  getMonthPayments,
  groupByDay,
  startOfMonth,
  summarizeMonth,
} from "../../domain/upcoming";
import type { TabStackNavigationProp, UpcomingStackList } from "../../navigations/types";
import UpcomingPaymentsScreen from "./upcomingPayments.screen";
import { useReminder } from "./useReminder";
import { useUpcomingData } from "./useUpcomingData";

interface ViewState {
  /** 보고 있는 달의 1일 */
  month: Date;
  /** 사용자가 고른 날. null이면 기본 규칙(가장 가까운 결제일 등) */
  selected: Date | null;
}

const UpcomingPaymentsLogic = () => {
  const navigation = useNavigation<TabStackNavigationProp<UpcomingStackList, "UpcomingRoot">>();
  const data = useUpcomingData();
  const reminder = useReminder(data.sample);
  const { subscriptions, today, rates, display, sample } = data;

  const initialView = useCallback(
    (): ViewState => ({
      month: startOfMonth(sample?.month ?? today),
      selected: sample?.selected ?? null,
    }),
    [sample, today],
  );
  const [view, setView] = useState<ViewState>(initialView);

  // 개발 샘플이 바뀌면 그 샘플의 처음 상태로
  // biome-ignore lint/correctness/useExhaustiveDependencies: 샘플이 바뀔 때만 (자정에 오늘이 바뀌어도 보던 달은 그대로)
  useEffect(() => {
    setView(initialView());
  }, [sample]); // 샘플이 바뀔 때만 (자정에 오늘이 바뀌어도 보던 달은 그대로)

  const payments = useMemo(
    () => getMonthPayments(subscriptions, view.month, { today, rates, display }),
    [subscriptions, view.month, today, rates, display],
  );
  const paymentsByDay = useMemo(() => groupByDay(payments), [payments]);
  const summary = useMemo(
    () => summarizeMonth(payments, view.month, today, display),
    [payments, view.month, today, display],
  );
  const selected = view.selected ?? defaultSelectedDate(payments, view.month, today);
  const selectedPayments = paymentsByDay.get(dayKey(selected)) ?? [];

  /** 날짜 칸 → 그날 선택. 앞뒤 달 칸이면 그 달로 넘어감 */
  const handleSelectDay = useCallback((date: Date) => {
    setView({ month: startOfMonth(date), selected: date });
  }, []);

  const handlePrevMonth = useCallback(() => {
    setView((prev) => ({ month: addMonths(prev.month, -1), selected: null }));
  }, []);

  const handleNextMonth = useCallback(() => {
    setView((prev) => ({ month: addMonths(prev.month, 1), selected: null }));
  }, []);

  /** 정류장 카드 행 → 구독 상세 (결제 예정 탭 스택에 쌓임) */
  const handleOpenSubscription = useCallback(
    (subscriptionId: string) => {
      navigation.navigate("SubscriptionDetail", { subscriptionId });
    },
    [navigation],
  );

  return (
    <UpcomingPaymentsScreen
      month={view.month}
      today={today}
      selected={selected}
      paymentsByDay={paymentsByDay}
      selectedPayments={selectedPayments}
      summary={summary}
      display={display}
      ready={data.ready}
      error={data.error}
      onRetry={data.retry}
      onSelectDay={handleSelectDay}
      onPrevMonth={handlePrevMonth}
      onNextMonth={handleNextMonth}
      onOpenSubscription={handleOpenSubscription}
      reminder={reminder}
      onLongPressTitle={data.devCycleSample}
    />
  );
};

export default UpcomingPaymentsLogic;
