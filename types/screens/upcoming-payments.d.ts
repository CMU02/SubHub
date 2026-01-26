import { Subscription } from "../Subscription";

/**
 * 결제 예정 항목
 */
export interface UpcomingPaymentItem {
  subscription: Subscription;
  nextPaymentDate: Date;
  daysUntil: number;
}

/**
 * 결과 모달 상태
 */
export interface ResultModalState {
  visible: boolean;
  type: "success" | "error";
  messageKey: string;
}

/**
 * 결제 예정일 화면 Props
 */
export interface UpcomingPaymentsScreenProps {
  upcomingPayments: UpcomingPaymentItem[];
  isLoading: boolean;
  onRefresh: () => void;
  isRefreshing: boolean;
  notificationEnabled: boolean;
  onToggleNotification: (enabled: boolean) => void;
  onSubscriptionPress: (subscriptionId: string) => void;
  resultModal: ResultModalState;
  onCloseResultModal: () => void;
  onTestNotification: () => void;
}
