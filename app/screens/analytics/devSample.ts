// ⚠️ 개발 전용: 분석 화면 상태(Figma 구독별·카테고리별·빈 상태 + 경계)를 실제 저장소를 건드리지 않고 확인하는 샘플.
// - useAnalyticsData·analytics.logic이 `__DEV__` 분기 안에서만 require하므로 릴리스 번들에는 들어가지 않음
// - AsyncStorage에 쓰지 않고 메모리에서 목록만 바꿔 보여 줌
// - 개발 빌드에서 큰 제목(Android는 앱 바 제목)을 길게 누르면 실제 데이터 → default → empty → flat → edge 순으로 바뀜
// 처음 열 탭은 screens/upcoming-payments/devSample.ts의 DEV_INITIAL_TAB을 "Analytics"로 바꿈
// 지울 때: 이 파일과 useAnalyticsData.ts·analytics.logic.tsx의 __DEV__ 분기만 지우면 됨
import { useMemo } from "react";
import { create } from "zustand";
import type { Subscription } from "../../types/Subscription";
import type { ExchangeRates } from "../../types/Currency";
import { C, FIGMA_SIX, RATES, sub } from "../home/devSample";

export type DevAnalyticsSampleName = "default" | "empty" | "flat" | "edge";

/** 앱을 켤 때 바로 보여 줄 샘플. 평소에는 null(실제 데이터) */
const AT_LAUNCH: DevAnalyticsSampleName | null = null;
/** 앱을 켤 때 처음 고를 보기. 평소에는 null(구독별) */
export const DEV_INITIAL_VIEW: "subscription" | "category" | null = null;
/** true면 화면을 그린 뒤 맨 아래로 스크롤 (탭 바가 마지막 행을 가리지 않는지 확인용) */
export const DEV_SCROLL_TO_END = false;

export interface DevAnalyticsSample {
  name: DevAnalyticsSampleName;
  subscriptions: Subscription[];
  rates: ExchangeRates;
}

// 고르게 퍼진 10개 (Figma에 없음): 70%까지 7개가 필요해 인사이트가 "상위 3개가 지출의 30%예요"로 바뀌는지 확인
const FLAT: Subscription[] = [
  sub("f1", "Notion", 8000, 1, C.indigo, "briefcase", "productivity"),
  sub("f2", "Disney+", 8000, 2, C.blue, "tv", "streaming"),
  sub("f3", "Watcha", 8000, 3, C.pink, "play", "streaming"),
  sub("f4", "Tving", 8000, 4, C.red, "tv", "streaming"),
  sub("f5", "Melon", 8000, 5, C.orange, "headphones", "music"),
  sub("f6", "Wavve", 8000, 6, C.yellow, "play", "streaming"),
  sub("f7", "Google One", 8000, 7, C.blue, "cloud", "cloud"),
  sub("f8", "Dropbox", 8000, 8, C.indigo, "cloud", "cloud"),
  sub("f9", "Adobe", 8000, 9, C.red, "briefcase", "productivity"),
  sub("f10", "Apple Music", 8000, 10, C.red, "music", "music"),
];

// 경계 확인용 (Figma에 없는 조합): 연간·주간·엔화, 구독 3개가 든 카테고리(링 3개·막대 3조각),
// 직접 입력한 영문 카테고리(조사를 붙일 수 없어 "상위 n개 카테고리"로 말함), 0원, 색 없음, 긴 이름
const EDGE: Subscription[] = [
  {
    ...sub("yearly", "도메인 연장", 240000, 16, C.green, "shield", "other"),
    billingCycle: "yearly",
  },
  {
    ...sub("weekly", "주간 신문", 3000, 0, C.indigo, "briefcase", "other"),
    billingCycle: "weekly",
    paymentWeekday: 3,
  },
  sub("jpy", "Nintendo Switch Online", 2400, 13, C.red, "gamepad", "Games", "JPY"),
  sub("s1", "Netflix", 13500, 5, C.red, "tv", "streaming"),
  sub("s2", "Disney+", 9900, 9, C.blue, "tv", "streaming"),
  sub("s3", "Watcha", 7900, 11, C.yellow, "play", "streaming"),
  sub("long", "Microsoft 365 Personal Family Plan", 8900, 8, C.orange, "briefcase", "productivity"),
  sub("free", "무료 체험", 0, 20, C.teal, "sparkles", "other"),
  { ...sub("plain", "이름이 아주 긴 구독 서비스 이름", 5500, 20, "", "", "") },
];

const build = (name: DevAnalyticsSampleName): DevAnalyticsSample => {
  const base = { name, rates: RATES };
  switch (name) {
    case "default":
      return { ...base, subscriptions: FIGMA_SIX };
    case "empty":
      return { ...base, subscriptions: [] };
    case "flat":
      return { ...base, subscriptions: FLAT };
    case "edge":
      return { ...base, subscriptions: EDGE };
  }
};

const ORDER: (DevAnalyticsSampleName | null)[] = [null, "default", "empty", "flat", "edge"];

interface DevSampleState {
  name: DevAnalyticsSampleName | null;
  cycle: () => void;
}

const useDevSampleStore = create<DevSampleState>((set, get) => ({
  name: AT_LAUNCH,
  cycle: () => set({ name: ORDER[(ORDER.indexOf(get().name) + 1) % ORDER.length] }),
}));

/** 현재 샘플(없으면 null)과 다음 샘플로 바꾸는 함수 */
export function useDevAnalyticsSample(): {
  sample: DevAnalyticsSample | null;
  cycle: () => void;
} {
  const name = useDevSampleStore((s) => s.name);
  const cycle = useDevSampleStore((s) => s.cycle);
  const sample = useMemo(() => (name ? build(name) : null), [name]);
  return { sample, cycle };
}
