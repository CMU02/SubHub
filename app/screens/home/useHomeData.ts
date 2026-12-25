// 홈 화면 데이터: 저장된 구독 + 환율 + 표시 통화(설정 → 통화) → domain/home.ts 모델

import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useState } from "react";
import { buildHomeModel, type HomeModel } from "../../domain/home";
import { useExchangeRate } from "../../hooks/useExchangeRate";
import { useToday } from "../../hooks/useToday";
import { syncReminders } from "../../services/notificationService";
import { deleteSubscription } from "../../services/subscriptionService";
import { useAddCompletionStore } from "../../stores/useAddCompletionStore";
import { useDisplayCurrency } from "../../stores/useSettingsStore";
import { useSubscriptionStore } from "../../stores/useSubscriptionStore";
import type { ExchangeRates } from "../../types/Currency";
import { FALLBACK_RATES } from "../../types/Currency";
import type { Subscription } from "../../types/Subscription";

// 타입만 가져오므로 릴리스 번들에는 영향 없음
type DevSampleHook = typeof import("./devSample").useDevHomeSample;

// 개발 빌드에서만 샘플 데이터 훅을 불러옴. 릴리스에서는 __DEV__가 false라 이 require가 번들에서 빠짐
const useDevHomeSample: DevSampleHook = __DEV__
  ? require("./devSample").useDevHomeSample
  : () => ({ sample: null, cycle: () => {} });

export interface HomeData {
  model: HomeModel;
  today: Date;
  rates: ExchangeRates;
  /** 첫 불러오기가 끝났는지 (그 전에는 빈 상태를 보여 주지 않음) */
  ready: boolean;
  error: string | null;
  retry: () => void;
  /** 구독을 지움. 성공 여부 */
  remove: (subscription: Subscription) => Promise<boolean>;
  /** 방금 추가한 구독 id (그 조각을 고름). 없으면 null */
  newSubscriptionId: string | null;
  /** 개발 빌드에서 샘플 상태를 바꾸는 함수 (릴리스에서는 undefined) */
  devCycleSample?: () => void;
}

export function useHomeData(): HomeData {
  const subscriptions = useSubscriptionStore((s) => s.subscriptions);
  const error = useSubscriptionStore((s) => s.error);
  const loadSubscriptions = useSubscriptionStore((s) => s.loadSubscriptions);
  const { rates } = useExchangeRate();
  const { displayCurrency, loaded: currencyLoaded } = useDisplayCurrency();
  const [ready, setReady] = useState(false);
  const today = useToday();
  const dev = useDevHomeSample();
  const justAddedId = useAddCompletionStore((s) => s.newSubscriptionId);

  // 화면에 돌아올 때마다 다시 읽음
  useFocusEffect(
    useCallback(() => {
      loadSubscriptions().finally(() => setReady(true));
    }, [loadSubscriptions]),
  );

  const sample = dev.sample;
  // 원화만 있으면 환율이 필요 없음. 외화는 환율을 받기 전까지 기본 환율로 계산해 합계가 ₩0으로 깜빡이지 않게 함
  const usedRates = sample?.rates ?? rates ?? FALLBACK_RATES;
  const usedToday = sample?.today ?? today;
  const source = sample?.subscriptions ?? subscriptions;
  const changedIds = sample?.changedIds;
  const newSubscriptionId = sample ? (sample.newId ?? null) : justAddedId;
  const newIds = useMemo(
    () => (newSubscriptionId ? new Set([newSubscriptionId]) : undefined),
    [newSubscriptionId],
  );

  const model = useMemo(
    () =>
      buildHomeModel(source, {
        today: usedToday,
        rates: usedRates,
        display: displayCurrency,
        changedIds,
        newIds,
      }),
    [source, usedToday, usedRates, displayCurrency, changedIds, newIds],
  );

  const remove = useCallback(
    async ({ id }: Subscription): Promise<boolean> => {
      const result = await deleteSubscription(id);
      if (!result.success) return false;
      // 지운 구독의 알림이 남지 않게 모두 취소하고 남은 구독으로 다시 채움
      void syncReminders({ force: true });
      await loadSubscriptions();
      return true;
    },
    [loadSubscriptions],
  );

  return {
    model,
    remove,
    today: usedToday,
    rates: usedRates,
    // 저장된 표시 통화를 읽기 전에는 합계를 원화로 잠깐 보여 주지 않게 기다림
    ready: (ready && currencyLoaded) || sample != null,
    error: sample ? null : error,
    retry: () => {
      loadSubscriptions();
    },
    newSubscriptionId,
    devCycleSample: __DEV__ ? dev.cycle : undefined,
  };
}
