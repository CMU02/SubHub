// 결제 예정 화면 데이터: 저장된 구독 + 환율 + 표시 통화 + 오늘 (개발 빌드에서는 샘플로 바꿔 볼 수 있음)

import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { startOfDay } from "../../domain/billing";
import type { DisplayCurrency } from "../../domain/money";
import { useExchangeRate } from "../../hooks/useExchangeRate";
import { useDisplayCurrency } from "../../stores/useSettingsStore";
import { useSubscriptionStore } from "../../stores/useSubscriptionStore";
import { type ExchangeRates, FALLBACK_RATES } from "../../types/Currency";
import type { Subscription } from "../../types/Subscription";

// 타입만 가져오므로 릴리스 번들에는 영향 없음
type DevSampleHook = typeof import("./devSample").useDevUpcomingSample;
export type DevUpcomingSample = import("./devSample").DevUpcomingSample;

// 개발 빌드에서만 샘플 데이터 훅을 불러옴. 릴리스에서는 __DEV__가 false라 이 require가 번들에서 빠짐
const useDevUpcomingSample: DevSampleHook = __DEV__
  ? require("./devSample").useDevUpcomingSample
  : () => ({ sample: null, cycle: () => {} });

export interface UpcomingData {
  subscriptions: readonly Subscription[];
  today: Date;
  rates: ExchangeRates;
  /** 합계·환산 줄의 통화 (설정 → 통화) */
  display: DisplayCurrency;
  /** 첫 불러오기가 끝났는지 (그 전에는 요약 줄을 비워 둠) */
  ready: boolean;
  error: string | null;
  retry: () => void;
  /** 개발 빌드 샘플 (릴리스에서는 항상 null) */
  sample: DevUpcomingSample | null;
  /** 개발 빌드에서 샘플 상태를 바꾸는 함수 (릴리스에서는 undefined) */
  devCycleSample?: () => void;
}

const sameDay = (a: Date, b: Date) => a.getTime() === b.getTime();

export function useUpcomingData(): UpcomingData {
  const subscriptions = useSubscriptionStore((s) => s.subscriptions);
  const error = useSubscriptionStore((s) => s.error);
  const loadSubscriptions = useSubscriptionStore((s) => s.loadSubscriptions);
  const { rates } = useExchangeRate();
  const { displayCurrency, loaded: currencyLoaded } = useDisplayCurrency();
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState(() => startOfDay(new Date()));
  const dev = useDevUpcomingSample();

  // 화면에 돌아올 때마다 다시 읽고, 자정이 지났으면 오늘을 바꿈
  useFocusEffect(
    useCallback(() => {
      const now = startOfDay(new Date());
      setToday((prev) => (sameDay(prev, now) ? prev : now));
      loadSubscriptions().finally(() => setReady(true));
    }, [loadSubscriptions]),
  );

  const sample = dev.sample;
  return {
    subscriptions: sample?.subscriptions ?? subscriptions,
    today: sample?.today ?? today,
    // 외화는 환율을 받기 전까지 기본 환율로 계산해 합계가 ₩0으로 깜빡이지 않게 함
    rates: sample?.rates ?? rates ?? FALLBACK_RATES,
    display: displayCurrency,
    ready: (ready && currencyLoaded) || sample != null,
    error: sample ? null : error,
    retry: () => {
      loadSubscriptions();
    },
    sample,
    devCycleSample: __DEV__ ? dev.cycle : undefined,
  };
}
