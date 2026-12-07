// 분석 화면 데이터: 저장된 구독 + 환율 + 표시 통화 → domain/analytics.ts 모델 (개발 빌드에서는 샘플로 바꿔 볼 수 있음)

import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useState } from "react";
import { type AnalyticsModel, buildAnalyticsModel } from "../../domain/analytics";
import { useExchangeRate } from "../../hooks/useExchangeRate";
import { useDisplayCurrency } from "../../stores/useSettingsStore";
import { useSubscriptionStore } from "../../stores/useSubscriptionStore";
import { type ExchangeRates, FALLBACK_RATES } from "../../types/Currency";

// 타입만 가져오므로 릴리스 번들에는 영향 없음
type DevSampleHook = typeof import("./devSample").useDevAnalyticsSample;

// 개발 빌드에서만 샘플 데이터 훅을 불러옴. 릴리스에서는 __DEV__가 false라 이 require가 번들에서 빠짐
const useDevAnalyticsSample: DevSampleHook = __DEV__
  ? require("./devSample").useDevAnalyticsSample
  : () => ({ sample: null, cycle: () => {} });

export interface AnalyticsData {
  model: AnalyticsModel;
  rates: ExchangeRates;
  /** 첫 불러오기가 끝났는지 (그 전에는 빈 상태를 보여 주지 않음) */
  ready: boolean;
  error: string | null;
  retry: () => void;
  /** 개발 빌드에서 샘플 상태를 바꾸는 함수 (릴리스에서는 undefined) */
  devCycleSample?: () => void;
}

export function useAnalyticsData(): AnalyticsData {
  const subscriptions = useSubscriptionStore((s) => s.subscriptions);
  const error = useSubscriptionStore((s) => s.error);
  const loadSubscriptions = useSubscriptionStore((s) => s.loadSubscriptions);
  const { rates } = useExchangeRate();
  const { displayCurrency, loaded: currencyLoaded } = useDisplayCurrency();
  const [ready, setReady] = useState(false);
  const dev = useDevAnalyticsSample();

  // 화면에 돌아올 때마다 다시 읽음
  useFocusEffect(
    useCallback(() => {
      loadSubscriptions().finally(() => setReady(true));
    }, [loadSubscriptions]),
  );

  const sample = dev.sample;
  // 외화는 환율을 받기 전까지 기본 환율로 계산해 합계가 ₩0으로 깜빡이지 않게 함
  const usedRates = sample?.rates ?? rates ?? FALLBACK_RATES;
  const source = sample?.subscriptions ?? subscriptions;

  const model = useMemo(
    () => buildAnalyticsModel(source, { rates: usedRates, display: displayCurrency }),
    [source, usedRates, displayCurrency],
  );

  return {
    model,
    rates: usedRates,
    ready: (ready && currencyLoaded) || sample != null,
    error: sample ? null : error,
    retry: () => {
      loadSubscriptions();
    },
    devCycleSample: __DEV__ ? dev.cycle : undefined,
  };
}
