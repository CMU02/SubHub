// 홈 화면 데이터: 저장된 구독 + 환율 + 표시 통화(설정 → 통화) → domain/home.ts 모델

import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import { startOfDay } from "../../domain/billing";
import { buildHomeModel, type HomeModel } from "../../domain/home";
import { useExchangeRate } from "../../hooks/useExchangeRate";
import { useAddCompletionStore } from "../../stores/useAddCompletionStore";
import { useDisplayCurrency } from "../../stores/useSettingsStore";
import { useSubscriptionStore } from "../../stores/useSubscriptionStore";
import type { ExchangeRates } from "../../types/Currency";
import { FALLBACK_RATES } from "../../types/Currency";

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

  // 자정이 지났으면 오늘을 바꿈 (노선도가 지난 날수만큼 왼쪽으로 이동)
  const refreshToday = useCallback(() => {
    const now = startOfDay(new Date());
    setToday((prev) => (sameDay(prev, now) ? prev : now));
  }, []);

  // 화면에 돌아올 때마다 다시 읽고 오늘을 확인
  useFocusEffect(
    useCallback(() => {
      refreshToday();
      loadSubscriptions().finally(() => setReady(true));
    }, [refreshToday, loadSubscriptions]),
  );

  // 홈이 보이는 동안에는 앱이 다시 켜질 때와 자정이 될 때도 확인.
  // 다른 탭에 있을 때는 홈으로 돌아올 때(위 focus) 바꿔서, 이동 애니메이션을 사용자가 보게 함
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshToday();
    });
    return () => sub.remove();
  }, [focused, refreshToday]);

  useEffect(() => {
    if (!focused) return;
    // 보고 있는 날의 다음 자정 직후 1초에 확인 (타이머가 조금 일찍 깨어나도 날이 바뀐 뒤가 되도록)
    const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const id = setTimeout(refreshToday, Math.max(0, midnight.getTime() - Date.now() + 1000));
    return () => clearTimeout(id);
  }, [focused, today, refreshToday]);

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
