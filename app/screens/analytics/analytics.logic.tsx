import { useState, useCallback, useMemo } from "react";
import { useFocusEffect } from "@react-navigation/native";
import AnalyticsScreen from "./analytics.screen";
import { useSubscriptionStore } from "../../stores/useSubscriptionStore";
import { useExchangeRate } from "../../hooks/useExchangeRate";
import { useLocalization } from "../../context/LocalizationProvider";
import { CategoryExpense, MonthlyExpense } from "../../types/screens/analytics";
import { CurrencyMode } from "../../types/Currency";
import { useTranslation } from "../../hooks/useTranslation";
import { convertToUSD, convertCurrency } from "../../utils/currencyFormatter";

// 카테고리별 색상 매핑
const CATEGORY_COLORS: Record<string, string> = {
  streaming: "#E50914",
  music: "#1DB954",
  cloud: "#4285F4",
  productivity: "#FF9500",
  shopping: "#FF2D55",
  other: "#8E8E93",
};

// 기본 색상 팔레트 (카테고리가 없는 경우)
const DEFAULT_COLORS = [
  "#007AFF",
  "#34C759",
  "#FF9500",
  "#FF2D55",
  "#AF52DE",
  "#5856D6",
  "#FF3B30",
  "#00C7BE",
];

const AnalyticsLogic = () => {
  const { t } = useTranslation();
  const { locale } = useLocalization();
  const { rates } = useExchangeRate();
  const {
    subscriptions,
    loading,
    refreshing,
    loadSubscriptions,
    handleRefresh,
  } = useSubscriptionStore();

  // 언어에 따른 기본 통화 결정
  const getDefaultCurrency = (): CurrencyMode => {
    switch (locale) {
      case "ko":
        return "KRW";
      case "ja":
        return "JPY";
      case "en":
      default:
        return "USD";
    }
  };

  const [selectedCurrency] = useState<CurrencyMode>(getDefaultCurrency());

  // 화면 포커스 시 데이터 로드
  useFocusEffect(
    useCallback(() => {
      loadSubscriptions();
    }, [loadSubscriptions]),
  );

  // 월간 총 지출 계산 (환율 변환 적용)
  const totalMonthly = useMemo(() => {
    if (!rates) return 0;

    // 먼저 모든 구독을 USD로 변환 후 월간 금액 계산
    const monthlyTotalUSD = subscriptions.reduce((sum, sub) => {
      // 각 구독의 통화를 USD로 변환
      const priceInUSD = convertToUSD(sub.price, sub.currency || "USD", rates);

      // 결제 주기에 따라 월간 금액으로 변환
      let monthlyAmount = priceInUSD;
      if (sub.billingCycle === "yearly") {
        monthlyAmount = priceInUSD / 12;
      } else if (sub.billingCycle === "weekly") {
        monthlyAmount = priceInUSD * 4.33;
      }
      return sum + monthlyAmount;
    }, 0);

    // 선택된 통화로 변환
    return convertCurrency(monthlyTotalUSD, selectedCurrency, rates);
  }, [subscriptions, selectedCurrency, rates]);

  // 연간 총 지출 계산
  const totalYearly = useMemo(() => {
    return totalMonthly * 12;
  }, [totalMonthly]);

  // 카테고리별 지출 데이터 계산 (환율 변환 적용)
  const categoryData = useMemo((): CategoryExpense[] => {
    if (!rates) return [];

    const categoryMap = new Map<string, { amount: number; count: number }>();

    subscriptions.forEach((sub) => {
      const category = sub.category || "other";

      // 각 구독의 통화를 USD로 변환
      const priceInUSD = convertToUSD(sub.price, sub.currency || "USD", rates);

      // 결제 주기에 따라 월간 금액으로 변환
      let monthlyAmountUSD = priceInUSD;
      if (sub.billingCycle === "yearly") {
        monthlyAmountUSD = priceInUSD / 12;
      } else if (sub.billingCycle === "weekly") {
        monthlyAmountUSD = priceInUSD * 4.33;
      }

      // 선택된 통화로 변환
      const monthlyAmount = convertCurrency(
        monthlyAmountUSD,
        selectedCurrency,
        rates,
      );

      const existing = categoryMap.get(category) || { amount: 0, count: 0 };
      categoryMap.set(category, {
        amount: existing.amount + monthlyAmount,
        count: existing.count + 1,
      });
    });

    const result: CategoryExpense[] = [];
    let colorIndex = 0;

    // totalMonthly가 0이면 비율 계산 불가
    const total = totalMonthly > 0 ? totalMonthly : 1;

    categoryMap.forEach((data, category) => {
      const percentage = Math.round((data.amount / total) * 100);
      const color =
        CATEGORY_COLORS[category] ||
        DEFAULT_COLORS[colorIndex % DEFAULT_COLORS.length];

      result.push({
        category: t(`addSubscription.categories.${category}`) || category,
        amount: Math.round(data.amount),
        percentage,
        color,
        count: data.count,
      });

      colorIndex++;
    });

    // 금액 기준 내림차순 정렬
    return result.sort((a, b) => b.amount - a.amount);
  }, [subscriptions, totalMonthly, selectedCurrency, rates, t]);

  // 월별 지출 추이 데이터 (최근 6개월, 구독 시작일 기준)
  const monthlyData = useMemo((): MonthlyExpense[] => {
    if (!rates) return [];

    const months: MonthlyExpense[] = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const targetYear = targetDate.getFullYear();
      const targetMonth = targetDate.getMonth();
      const monthLabel = `${targetMonth + 1}${t("analytics.monthSuffix")}`;

      // 해당 월에 활성화된 구독만 필터링 (createdAt 기준)
      const activeSubscriptions = subscriptions.filter((sub) => {
        const createdDate = new Date(sub.createdAt);
        // 구독 생성일이 해당 월의 마지막 날 이전이면 활성화된 것으로 간주
        const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0);
        return createdDate <= lastDayOfMonth;
      });

      // 해당 월의 총 지출 계산
      const monthlyTotalUSD = activeSubscriptions.reduce((sum, sub) => {
        const priceInUSD = convertToUSD(
          sub.price,
          sub.currency || "USD",
          rates,
        );

        let monthlyAmount = priceInUSD;
        if (sub.billingCycle === "yearly") {
          monthlyAmount = priceInUSD / 12;
        } else if (sub.billingCycle === "weekly") {
          monthlyAmount = priceInUSD * 4.33;
        }
        return sum + monthlyAmount;
      }, 0);

      const monthlyTotal = convertCurrency(
        monthlyTotalUSD,
        selectedCurrency,
        rates,
      );

      months.push({
        month: targetDate.toISOString(),
        amount: Math.round(monthlyTotal),
        label: monthLabel,
      });
    }

    return months;
  }, [subscriptions, selectedCurrency, rates, t]);

  return (
    <AnalyticsScreen
      subscriptions={subscriptions}
      isLoading={loading}
      onRefresh={handleRefresh}
      isRefreshing={refreshing}
      selectedCurrency={selectedCurrency}
      totalMonthly={Math.round(totalMonthly)}
      totalYearly={Math.round(totalYearly)}
      categoryData={categoryData}
      monthlyData={monthlyData}
    />
  );
};

export default AnalyticsLogic;
