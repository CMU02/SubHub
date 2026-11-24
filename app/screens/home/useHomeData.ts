// 홈 화면 데이터: 저장된 구독 + 환율 + 표시 통화(설정 → 통화) → domain/home.ts 모델
import { useCallback, useMemo, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { useSubscriptionStore } from "../../stores/useSubscriptionStore";
import { useAddCompletionStore } from "../../stores/useAddCompletionStore";
import { useExchangeRate } from "../../hooks/useExchangeRate";
import { useDisplayCurrency } from "../../stores/useSettingsStore";
import { FALLBACK_RATES } from "../../types/Currency";
import { startOfDay } from "../../domain/billing";
import { buildHomeModel, type HomeModel } from "../../domain/home";
import type { ExchangeRates } from "../../types/Currency";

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
  /** 방금 추가한 구독 id (노선도의 새 정류장). 없으면 null */
  newSubscriptionId: string | null;
  /** 개발 빌드에서 샘플 상태를 바꾸는 함수 (릴리스에서는 undefined) */
  devCycleSample?: () => void;
}

const sameDay = (a: Date, b: Date) => a.getTime() === b.getTime();

export function useHomeData(): HomeData {
  const subscriptions = useSubscriptionStore((s) => s.subscriptions);
  const error = useSubscriptionStore((s) => s.error);
  const loadSubscriptions = useSubscriptionStore((s) => s.loadSubscriptions);
  const { rates } = useExchangeRate();
  const { displayCurrency, loaded: currencyLoaded } = useDisplayCurrency();
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState(() => startOfDay(new Date()));
  const dev = useDevHomeSample();
  const justAddedId = useAddCompletionStore((s) => s.newSubscriptionId);

  // 화면에 돌아올 때마다 다시 읽고, 자정이 지났으면 오늘을 바꿈
  useFocusEffect(
    useCallback(() => {
      const now = startOfDay(new Date());
      setToday((prev) => (sameDay(prev, now) ? prev : now));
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

  return {
    model,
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
