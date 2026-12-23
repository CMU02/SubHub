// 구독 상세 데이터: 불러오기, 요금 변경 확인 표시, 저장, 삭제, 알림 다시 예약
// - 화면을 열 때 이미 "확인 안 함"인 요금 변경이 있으면 한 번만 확인 표시 (방금 저장한 변경은 홈에 남도록 다시 표시하지 않음)
// - 저장·삭제 뒤에는 이 구독의 결제 알림을 취소하고(삭제), 다시 예약함(저장. 알림이 꺼져 있으면 예약하지 않음)
// - 개발 빌드에서 id가 "dev-"로 시작하면 devSample의 메모리 목록만 씀 (저장소·알림을 건드리지 않음)
import { useCallback, useEffect, useRef, useState } from "react";
import { startOfDay } from "../../domain/billing";
import type { DisplayCurrency } from "../../domain/money";
import { hasUnseenPriceChange } from "../../domain/priceChange";
import { useExchangeRate } from "../../hooks/useExchangeRate";
import {
  cancelPaymentNotification,
  schedulePaymentNotification,
} from "../../services/notificationService";
import {
  deleteSubscription,
  getSubscriptionById,
  updateSubscription,
} from "../../services/subscriptionService";
import { useDisplayCurrency } from "../../stores/useSettingsStore";
import { useSubscriptionStore } from "../../stores/useSubscriptionStore";
import type { ExchangeRates } from "../../types/Currency";
import { FALLBACK_RATES } from "../../types/Currency";
import type { Subscription, UpdateSubscriptionInput } from "../../types/Subscription";

type DevSample = typeof import("./devSample");
// 개발 빌드에서만 샘플 모듈을 불러옴. 릴리스에서는 __DEV__가 false라 이 require가 번들에서 빠짐
const dev: DevSample | null = __DEV__ ? require("./devSample") : null;

export type DetailStatus = "loading" | "ready" | "notFound" | "error";
export type DetailMode = "view" | "edit" | "error" | "delete" | "menu";

export interface DetailData {
  status: DetailStatus;
  subscription: Subscription | null;
  /** 전체 구독 (구독료에서 차지하는 비율 계산용) */
  subscriptions: readonly Subscription[];
  today: Date;
  rates: ExchangeRates;
  /** 환산 줄·환율 안내의 통화 (설정 → 통화) */
  display: DisplayCurrency;
  reload: () => void;
  /** 저장. 실패하면 null */
  save: (input: UpdateSubscriptionInput) => Promise<Subscription | null>;
  /** 삭제. 성공 여부 */
  remove: () => Promise<boolean>;
  /** 개발 샘플을 열 때 처음 보여 줄 상태 (평소에는 view) */
  initialMode: DetailMode;
}

export function useSubscriptionDetail(subscriptionId: string): DetailData {
  const isDev = dev?.isDevId(subscriptionId);
  const devSubscription = dev?.useDevDetailStore((s) => s.subscriptions[subscriptionId]) ?? null;
  const devSubscriptions = dev?.useDevDetailStore((s) => s.subscriptions);
  const storedSubscriptions = useSubscriptionStore((s) => s.subscriptions);
  const loadSubscriptions = useSubscriptionStore((s) => s.loadSubscriptions);
  const { rates } = useExchangeRate();
  const { displayCurrency } = useDisplayCurrency();

  // 화면을 여는 동안 오늘은 고정 (렌더마다 새 Date를 만들지 않게)
  const [realToday] = useState(() => startOfDay(new Date()));
  const [status, setStatus] = useState<DetailStatus>("loading");
  const [stored, setStored] = useState<Subscription | null>(null);
  const [initialMode] = useState<DetailMode>(() =>
    isDev && dev ? dev.takeLaunchMode(subscriptionId) : "view",
  );
  // 화면을 연 뒤 첫 불러오기에서만 확인 표시
  const seenHandledRef = useRef<string | null>(null);

  const markSeen = useCallback(async (sub: Subscription) => {
    if (seenHandledRef.current === sub.id) return;
    seenHandledRef.current = sub.id;
    if (!hasUnseenPriceChange(sub)) return;
    if (dev?.isDevId(sub.id)) {
      dev.useDevDetailStore.getState().put({ ...sub, priceChangeSeen: true });
      return;
    }
    const result = await updateSubscription(sub.id, { priceChangeSeen: true });
    if (result.success && result.data) setStored(result.data);
  }, []);

  const load = useCallback(async () => {
    if (isDev) return;
    setStatus("loading");
    // 비율은 전체 목록으로 계산하므로, 아직 불러오지 않았으면 함께 불러옴
    if (!useSubscriptionStore.getState().subscriptions.length) loadSubscriptions();
    try {
      const result = await getSubscriptionById(subscriptionId);
      if (!result.success || !result.data) {
        setStatus("notFound");
        return;
      }
      setStored(result.data);
      setStatus("ready");
      markSeen(result.data).catch((error) => console.error("요금 변경 확인 표시 오류:", error));
    } catch (error) {
      console.error("구독 불러오기 오류:", error);
      setStatus("error");
    }
  }, [isDev, subscriptionId, markSeen, loadSubscriptions]);

  useEffect(() => {
    load();
  }, [load]);

  // 개발 샘플: 메모리 목록에서 바로 읽음
  useEffect(() => {
    if (!isDev) return;
    if (devSubscription) {
      setStatus("ready");
      markSeen(devSubscription);
    } else {
      setStatus("notFound");
    }
  }, [isDev, devSubscription, markSeen]);

  const subscription = isDev ? devSubscription : stored;

  const save = useCallback(
    async (input: UpdateSubscriptionInput): Promise<Subscription | null> => {
      if (!subscription) return null;
      if (dev?.isDevId(subscription.id)) {
        const updated = { ...subscription, ...input, updatedAt: new Date().toISOString() };
        dev.useDevDetailStore.getState().put(updated);
        return updated;
      }
      const result = await updateSubscription(subscription.id, input);
      if (!result.success || !result.data) return null;
      const updated = result.data;
      setStored(updated);
      // 결제일·요일·금액이 바뀌었을 수 있으므로 이 구독의 알림을 다시 예약 (알림이 꺼져 있으면 예약하지 않음)
      try {
        await cancelPaymentNotification(updated.id);
        await schedulePaymentNotification(updated);
      } catch (error) {
        console.error("알림 다시 예약 오류:", error);
      }
      loadSubscriptions();
      return updated;
    },
    [subscription, loadSubscriptions],
  );

  const remove = useCallback(async (): Promise<boolean> => {
    if (!subscription) return false;
    if (dev?.isDevId(subscription.id)) {
      dev.useDevDetailStore.getState().remove(subscription.id);
      return true;
    }
    const result = await deleteSubscription(subscription.id);
    if (!result.success) return false;
    try {
      await cancelPaymentNotification(subscription.id);
    } catch (error) {
      console.error("알림 취소 오류:", error);
    }
    loadSubscriptions();
    return true;
  }, [subscription, loadSubscriptions]);

  return {
    status,
    subscription,
    subscriptions:
      isDev && dev && devSubscriptions ? dev.homeSampleOf(devSubscriptions) : storedSubscriptions,
    today: isDev && dev ? dev.DEV_TODAY : realToday,
    rates: isDev && dev ? dev.DEV_RATES : (rates ?? FALLBACK_RATES),
    display: displayCurrency,
    reload: () => {
      load();
    },
    save,
    remove,
    initialMode,
  };
}
