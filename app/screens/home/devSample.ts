// ⚠️ 개발 전용: 홈 화면 상태(Figma default·dense·today·changed·empty)를 실제 저장소를 건드리지 않고 확인하는 샘플.
// - useHomeData가 `if (__DEV__)` 분기 안에서만 require하므로 릴리스 번들에는 들어가지 않음
// - AsyncStorage(@subhub_subscriptions)에 쓰지 않고 메모리에서 목록만 바꿔 보여 줌
// - 개발 빌드에서 상단 제목을 길게 누르면 실제 데이터 → default → changed → today → dense → many → empty → edge → completion → sameDay 순으로 바뀜
// 지울 때: 이 파일과 useHomeData.ts의 __DEV__ 분기만 지우면 됨
import { useMemo } from "react";
import { create } from "zustand";
import type { ExchangeRates } from "../../types/Currency";
import type { Subscription } from "../../types/Subscription";

export type DevHomeSampleName =
  | "default"
  | "changed"
  | "today"
  | "dense"
  | "many"
  | "empty"
  | "edge"
  | "completion"
  | "sameDay";

/** 앱을 켤 때 바로 보여 줄 샘플. 평소에는 null(실제 데이터). 추가 완료 화면은 camera-capture/devSample.ts의 스위치가 "completion"으로 켬 */
const AT_LAUNCH: DevHomeSampleName | null = __DEV__
  ? (require("../camera-capture/devSample").devHomeSampleAtLaunch() as DevHomeSampleName | null)
  : null;
/** true면 샘플을 실제 오늘 날짜 기준으로 보여 줌 (기본은 Figma 기준일로 고정) */
const USE_REAL_CLOCK = false;
/** true면 화면을 그린 뒤 맨 아래로 스크롤 (탭 바가 마지막 행을 가리지 않는지 확인용) */
export const DEV_SCROLL_TO_END = false;

export interface DevHomeSample {
  name: DevHomeSampleName;
  subscriptions: Subscription[];
  today: Date;
  rates: ExchangeRates;
  changedIds: ReadonlySet<string>;
  /** 방금 추가로 보여 줄 구독 id (추가 완료 화면) */
  newId?: string;
}

// Figma 시안 기준: 환율 1,450원/$
export const RATES: ExchangeRates = { USD_KRW: 1450, USD_JPY: 150, lastUpdated: 0 };

export const C = {
  blue: "#007AFF",
  red: "#FF3B30",
  green: "#34C759",
  orange: "#FF9500",
  pink: "#FF2D55",
  indigo: "#5856D6",
  teal: "#00C7BE",
  purple: "#AF52DE",
  yellow: "#FFD60A",
};

export const sub = (
  id: string,
  serviceName: string,
  price: number,
  paymentDate: number,
  color: string,
  icon: string,
  category: string,
  currency = "KRW",
): Subscription => ({
  id: `dev-${id}`,
  userId: "local-user",
  serviceName,
  category,
  price,
  currency,
  billingCycle: "monthly",
  paymentDate,
  color,
  icon,
  createdAt: "2026-01-10T00:00:00.000Z",
  updatedAt: "2026-01-10T00:00:00.000Z",
});

// Figma Home default (2026-11-23 기준 D-2 쿠팡 와우, D-5 iCloud+ …)
export const FIGMA_SIX = [
  sub("chatgpt", "ChatGPT Plus", 20, 21, C.teal, "sparkles", "productivity", "USD"),
  sub("youtube", "YouTube Premium", 14900, 12, C.pink, "play", "streaming"),
  sub("netflix", "Netflix", 13500, 5, C.red, "tv", "streaming"),
  sub("spotify", "Spotify", 11990, 18, C.green, "music", "music"),
  sub("coupang", "쿠팡 와우", 7890, 25, C.orange, "shopping", "shopping"),
  sub("icloud", "iCloud+", 4400, 28, C.blue, "cloud", "cloud"),
];

// Figma Home dense: 13개, ₩136,580. Figma 시안의 남은 일수 그대로 (D-1 오늘 점 합침, D-3~6 묶음, 나머지 8개는 점)
const DENSE = [
  sub("notion", "Notion", 5000, 24, C.indigo, "briefcase", "productivity"), // D-1
  sub("coupang", "쿠팡 와우", 7890, 26, C.orange, "shopping", "shopping"), // D-3
  sub("disney", "Disney+", 9900, 27, C.blue, "tv", "streaming"), // D-4
  sub("watcha", "Watcha", 7900, 28, C.pink, "play", "streaming"), // D-5
  sub("tving", "Tving", 7400, 29, C.red, "tv", "streaming"), // D-6
  sub("adobe", "Adobe", 8900, 1, C.red, "briefcase", "productivity"), // D-8
  sub("netflix", "Netflix", 13500, 5, C.red, "tv", "streaming"), // D-12
  sub("icloud", "iCloud+", 4400, 8, C.blue, "cloud", "cloud"), // D-15
  sub("melon", "Melon", 7900, 10, C.orange, "headphones", "music"), // D-17
  sub("youtube", "YouTube Premium", 14900, 12, C.pink, "play", "streaming"), // D-19
  sub("wavve", "Wavve", 7900, 15, C.yellow, "play", "streaming"), // D-22
  sub("spotify", "Spotify", 11990, 18, C.green, "music", "music"), // D-25
  sub("chatgpt", "ChatGPT Plus", 20, 21, C.teal, "sparkles", "productivity", "USD"), // D-28
];

// 20개: 한 화면에 다 들어가는지, 마지막 줄에서 펼쳤을 때 가리지 않는지
const MANY = [
  ...DENSE,
  sub("millie", "밀리의 서재", 9900, 16, C.yellow, "book", "other"),
  sub("baemin", "배민클럽", 3990, 17, C.teal, "shopping", "shopping"),
  sub("canva", "Canva", 14000, 19, C.purple, "sparkles", "productivity"),
  sub("nintendo", "닌텐도", 3900, 20, C.red, "gamepad", "other"),
  sub("gym", "헬스장", 59000, 20, C.blue, "shield", "other"),
  sub("welaaa", "윌라", 9900, 22, C.pink, "headphones", "music"),
  sub("small", "아주 싼 구독", 500, 22, C.green, "cloud", "cloud"),
];

// 경계 확인용 (Figma에 없는 조합): 같은 날 두 건, 먼 묶음, 긴 이름, 엔화, 연간, 색·아이콘 없음
// 연간 구독이 있어 합계 위에 "월 환산" 라벨이 붙음 (매월만인 default 등에서는 없음)
// (주간 결제는 30일에 4번 찍혀 촘촘한 상태가 되므로 "dense"에서 확인)
const EDGE: Subscription[] = [
  sub("same1", "Apple Music", 10900, 26, C.red, "music", "music"),
  sub("same2", "Google One", 2400, 26, C.blue, "cloud", "cloud"),
  sub("far1", "Microsoft 365 Personal Family", 8900, 8, C.orange, "briefcase", "productivity"),
  sub("far2", "Dropbox", 15000, 9, C.indigo, "cloud", "cloud"),
  sub("jpy", "Nintendo Switch Online", 2400, 13, C.red, "gamepad", "other", "JPY"),
  {
    ...sub("yearly", "도메인 연장", 24000, 16, C.green, "shield", "other"),
    billingCycle: "yearly",
    createdAt: "2025-12-03T00:00:00.000Z",
  },
  { ...sub("plain", "이름이 아주 긴 구독 서비스 이름", 5500, 20, "", "", "") },
];

const day = (m: number, d: number) => new Date(2026, m - 1, d);

const build = (name: DevHomeSampleName): DevHomeSample => {
  const base = { name, rates: RATES, changedIds: new Set<string>() };
  switch (name) {
    case "default":
      return { ...base, subscriptions: FIGMA_SIX, today: day(11, 23) };
    case "changed":
      // iCloud+ 요금이 ₩4,400 → ₩4,900로 바뀐 상태
      return {
        ...base,
        subscriptions: FIGMA_SIX.map((s) => (s.id === "dev-icloud" ? { ...s, price: 4900 } : s)),
        today: day(11, 23),
        changedIds: new Set(["dev-icloud"]),
      };
    case "today":
      return { ...base, subscriptions: FIGMA_SIX, today: day(11, 25) };
    case "dense":
      return { ...base, subscriptions: DENSE, today: day(11, 23) };
    case "many":
      return { ...base, subscriptions: MANY, today: day(11, 23) };
    case "empty":
      return { ...base, subscriptions: [], today: day(11, 23) };
    case "completion":
      // Figma add completion: 기본 6개 중 ChatGPT Plus를 방금 추가한 상태
      return { ...base, subscriptions: FIGMA_SIX, today: day(11, 23), newId: "dev-chatgpt" };
    case "sameDay":
      // 11/25에 네 개 (층 2개 + "외 2개")
      return {
        ...base,
        subscriptions: [
          sub("netflix", "Netflix", 13500, 25, C.red, "tv", "streaming"),
          sub("disney", "Disney+", 9900, 25, C.indigo, "tv", "streaming"),
          sub("coupang", "쿠팡 와우", 7890, 25, C.orange, "shopping", "shopping"),
          sub("notion", "Notion", 5000, 25, C.purple, "briefcase", "productivity"),
          ...FIGMA_SIX.filter((s) => !["dev-netflix", "dev-coupang"].includes(s.id)),
        ],
        today: day(11, 23),
      };
    case "edge":
      return {
        ...base,
        subscriptions: EDGE,
        today: day(11, 23),
        changedIds: new Set(["dev-far2"]),
      };
  }
};

const ORDER: (DevHomeSampleName | null)[] = [
  null,
  "default",
  "changed",
  "today",
  "dense",
  "many",
  "empty",
  "edge",
  "completion",
  "sameDay",
];

interface DevSampleState {
  name: DevHomeSampleName | null;
  cycle: () => void;
}

const useDevSampleStore = create<DevSampleState>((set, get) => ({
  name: AT_LAUNCH,
  cycle: () => set({ name: ORDER[(ORDER.indexOf(get().name) + 1) % ORDER.length] }),
}));

/** 현재 샘플(없으면 null)과 다음 샘플로 바꾸는 함수 */
export function useDevHomeSample(): { sample: DevHomeSample | null; cycle: () => void } {
  const name = useDevSampleStore((s) => s.name);
  const cycle = useDevSampleStore((s) => s.cycle);
  const sample = useMemo(() => {
    if (!name) return null;
    const built = build(name);
    return USE_REAL_CLOCK ? { ...built, today: new Date() } : built;
  }, [name]);
  return { sample, cycle };
}
