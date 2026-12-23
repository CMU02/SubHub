// ⚠️ 개발 전용: 결제 예정 화면 상태(Figma 기본·고른 날·빈 날·다음 달·알림 권한 꺼짐·오늘 결제)를 실제 저장소를 건드리지 않고 확인하는 샘플.
// - useUpcomingData·MainTabs가 `__DEV__` 분기 안에서만 require하므로 릴리스 번들에는 들어가지 않음
// - AsyncStorage에 쓰지 않고, 샘플일 때는 알림 스위치도 권한 요청·예약 없이 화면 상태만 바꿈
// - 개발 빌드에서 큰 제목(Android는 앱 바 제목)을 길게 누르면 실제 데이터 → default → day → empty → nextMonth → denied → dense → today 순으로 바뀜
// 지울 때: 이 파일과 useUpcomingData.ts·MainTabs.tsx의 __DEV__ 분기만 지우면 됨
import { useMemo } from "react";
import { create } from "zustand";
import { startOfDay } from "../../domain/billing";
import type { ExchangeRates } from "../../types/Currency";
import type { Subscription } from "../../types/Subscription";
import { C, FIGMA_SIX, RATES, sub } from "../home/devSample";

export type DevUpcomingSampleName =
  | "default"
  | "day"
  | "empty"
  | "nextMonth"
  | "denied"
  | "dense"
  | "today";

/** 앱을 켤 때 바로 보여 줄 샘플. 평소에는 null(실제 데이터) */
const AT_LAUNCH: DevUpcomingSampleName | null = null;
/** 앱을 켤 때 처음 열 탭. 평소에는 null(홈). 분석 탭 확인 때는 "Analytics", 설정 탭은 "Settings" */
export const DEV_INITIAL_TAB: "UpcomingPayments" | "Analytics" | "Settings" | null = null;
/** true면 샘플을 실제 오늘 날짜 기준으로 보여 줌 (기본은 Figma 기준일 2026-11-23로 고정) */
const USE_REAL_CLOCK = false;
/** true면 화면을 그린 뒤 맨 아래로 스크롤 (탭 바가 마지막 카드를 가리지 않는지 확인용) */
export const DEV_SCROLL_TO_END = false;

export interface DevUpcomingSample {
  name: DevUpcomingSampleName;
  subscriptions: Subscription[];
  today: Date;
  rates: ExchangeRates;
  /** 처음 보여 줄 달 (없으면 오늘이 있는 달) */
  month?: Date;
  /** 처음 고른 날 (없으면 남은 결제 전체) */
  selected?: Date;
  /** 알림 스위치 상태 */
  reminderOn: boolean;
  /** 알림 권한이 꺼진 안내를 보여 줄지 */
  denied: boolean;
}

const day = (m: number, d: number) => new Date(2026, m - 1, d);

// 경계 확인용 (Figma에 없는 조합): 매주 결제(25일은 쿠팡과 두 층), 27일 4건(두 층 + 나머지 층),
// 31일 결제(11월은 30일로), 12일 2건
const DENSE: Subscription[] = [
  ...FIGMA_SIX,
  {
    ...sub("weekly", "주간 신문", 3000, 0, C.indigo, "briefcase", "other"),
    billingCycle: "weekly",
    paymentWeekday: 3, // 매주 수요일
  },
  sub("same1", "Apple Music", 10900, 27, C.red, "music", "music"),
  sub("same2", "Google One", 2400, 27, C.blue, "cloud", "cloud"),
  sub("same3", "Disney+", 9900, 27, C.purple, "tv", "streaming"),
  sub("same4", "Watcha", 7900, 27, C.yellow, "play", "streaming"),
  sub("end", "Microsoft 365 Personal Family", 8900, 31, C.green, "briefcase", "productivity"),
  sub("past2", "Dropbox", 15000, 12, C.indigo, "cloud", "cloud"),
];

const build = (name: DevUpcomingSampleName): DevUpcomingSample => {
  const base = { name, rates: RATES, today: day(11, 23), reminderOn: true, denied: false };
  switch (name) {
    case "default":
      return { ...base, subscriptions: FIGMA_SIX };
    case "day":
      return { ...base, subscriptions: FIGMA_SIX, selected: day(11, 5) };
    case "empty":
      return { ...base, subscriptions: FIGMA_SIX, selected: day(11, 26) };
    case "nextMonth":
      return { ...base, subscriptions: FIGMA_SIX, month: day(12, 1) };
    case "denied":
      return { ...base, subscriptions: FIGMA_SIX, reminderOn: false, denied: true };
    case "dense":
      return { ...base, subscriptions: DENSE };
    case "today":
      return { ...base, subscriptions: DENSE, today: day(11, 27) };
  }
};

const ORDER: (DevUpcomingSampleName | null)[] = [
  null,
  "default",
  "day",
  "empty",
  "nextMonth",
  "denied",
  "dense",
  "today",
];

interface DevSampleState {
  name: DevUpcomingSampleName | null;
  cycle: () => void;
}

const useDevSampleStore = create<DevSampleState>((set, get) => ({
  name: AT_LAUNCH,
  cycle: () => set({ name: ORDER[(ORDER.indexOf(get().name) + 1) % ORDER.length] }),
}));

/** 현재 샘플(없으면 null)과 다음 샘플로 바꾸는 함수 */
export function useDevUpcomingSample(): {
  sample: DevUpcomingSample | null;
  cycle: () => void;
} {
  const name = useDevSampleStore((s) => s.name);
  const cycle = useDevSampleStore((s) => s.cycle);
  const sample = useMemo(() => {
    if (!name) return null;
    const built = build(name);
    return USE_REAL_CLOCK ? { ...built, today: startOfDay(new Date()) } : built;
  }, [name]);
  return { sample, cycle };
}
