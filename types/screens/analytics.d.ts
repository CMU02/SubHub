import { Subscription } from "../Subscription";

// 정렬 옵션 타입
export type SortOption = "name" | "price" | "paymentDate" | "createdAt";
export type SortOrder = "asc" | "desc";

// 카테고리별 지출 데이터
export interface CategoryExpense {
  category: string;
  amount: number;
  percentage: number;
  color: string;
  count: number;
}

// 월별 지출 데이터
export interface MonthlyExpense {
  month: string;
  amount: number;
  label: string;
}

// 분석 화면 Props
export interface AnalyticsScreenProps {
  subscriptions: Subscription[];
  isLoading: boolean;
  onRefresh: () => void;
  isRefreshing: boolean;
  selectedCurrency: string;
  totalMonthly: number;
  totalYearly: number;
  categoryData: CategoryExpense[];
  monthlyData: MonthlyExpense[];
}
