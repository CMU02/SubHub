// ⚠️ 개발 전용: 구독 상세 화면 상태(Figma 보기 매월·매주·매년·달러, 수정, 수정 오류, 삭제 확인)를
// 실제 저장소를 건드리지 않고 확인하는 샘플.
// - useSubscriptionDetail·subDetail.logic·AppNaviContainer가 `__DEV__` 분기 안에서만 require하므로 릴리스 번들에는 들어가지 않음
// - id가 "dev-"로 시작하면 이 파일의 메모리 목록에서 읽고, 저장·삭제·확인 표시·알림 예약은 메모리에서만 처리함
//   (홈 개발 샘플의 행을 눌러도 같은 id로 열림)
// - 개발 빌드에서 제목을 길게 누르면 netflix → weekly → yearly → usd 순으로 바뀜
// 지울 때: 이 파일과 useSubscriptionDetail.ts·subDetail.logic.tsx·navigations/AppNaviContainer.tsx의 __DEV__ 분기만 지우면 됨
import { create } from "zustand";
import type { Subscription } from "../../types/Subscription";
import { C, FIGMA_SIX, RATES, sub } from "../home/devSample";

export type DevDetailSampleName = "netflix" | "weekly" | "yearly" | "usd";
/** menu: 수정 상태에서 카테고리 메뉴를 펼침 (메뉴 모양 확인용) */
export type DevDetailMode = "view" | "edit" | "error" | "delete" | "menu";

/** 앱을 켤 때 바로 열 상세 샘플과 상태. 처음 탭(DEV_INITIAL_TAB, 없으면 홈)의 스택 안에서 열림. 평소에는 null */
export const DEV_DETAIL_AT_LAUNCH = null as {
  sample: DevDetailSampleName;
  mode: DevDetailMode;
} | null;

/** Figma 기준일·환율 */
export const DEV_TODAY = new Date(2026, 10, 23);
export const DEV_RATES = RATES;

const SAMPLES: Record<DevDetailSampleName, Subscription> = {
  // Figma detail-view: 매월 5일 · 다음 결제 12월 5일 (D-12)
  netflix: {
    ...sub("netflix", "Netflix", 13500, 5, C.red, "tv", "streaming"),
    paymentMethod: "credit_card",
  },
  // Figma detail-weekly: 매주 월요일. 기준일(11/23)이 월요일이라 billing.ts 규칙상 "오늘 결제"(D-0)로 보임
  weekly: {
    ...sub("salad", "샐러드 정기배송", 39000, 1, C.green, "shopping", "shopping"),
    billingCycle: "weekly",
    paymentDate: undefined,
    paymentWeekday: 1,
  },
  // Figma detail-yearly: 매년 3월 2일 (연간 결제 달은 등록한 달), $96.00 ≈ ₩139,200, D-99
  yearly: {
    ...sub("notion-ai", "Notion AI", 96, 2, "#8E8E93", "sparkles", "productivity", "USD"),
    billingCycle: "yearly",
    paymentMethod: "credit_card",
    createdAt: "2026-03-02T09:00:00.000Z",
  },
  // Figma detail-usd: $20.00 ≈ ₩29,000, 매월 21일 (D-28)
  usd: sub("chatgpt", "ChatGPT Plus", 20, 21, C.teal, "sparkles", "productivity", "USD"),
};

const ORDER: DevDetailSampleName[] = ["netflix", "weekly", "yearly", "usd"];

export const devSampleId = (name: DevDetailSampleName): string => SAMPLES[name].id;

/** 다음 샘플 id (제목 길게 누르기) */
export const nextDevSampleId = (currentId: string): string => {
  const index = ORDER.findIndex((name) => SAMPLES[name].id === currentId);
  return SAMPLES[ORDER[(index + 1) % ORDER.length]].id;
};

export const isDevId = (id: string): boolean => id.startsWith("dev-");

// 메모리 목록: 상세 샘플 + 홈 샘플 (같은 id면 상세 샘플이 우선). 수정·삭제는 여기에만 반영
interface DevDetailStore {
  subscriptions: Record<string, Subscription>;
  put: (subscription: Subscription) => void;
  remove: (id: string) => void;
}

const initial = Object.fromEntries([...FIGMA_SIX, ...Object.values(SAMPLES)].map((s) => [s.id, s]));

export const useDevDetailStore = create<DevDetailStore>((set) => ({
  subscriptions: initial,
  put: (subscription) =>
    set((state) => ({
      subscriptions: { ...state.subscriptions, [subscription.id]: subscription },
    })),
  remove: (id) =>
    set((state) => {
      const next = { ...state.subscriptions };
      delete next[id];
      return { subscriptions: next };
    }),
}));

/** 비율을 셀 때 함께 있는 구독: Figma 홈의 6개 (Netflix가 17%) */
export const homeSampleOf = (subscriptions: Record<string, Subscription>): Subscription[] =>
  FIGMA_SIX.map((s) => subscriptions[s.id]).filter((s) => s != null);

/** 앱을 켤 때 열 상태 (한 번만 씀: 다시 열면 보기 상태) */
let launchModeUsed = false;
export const takeLaunchMode = (id: string): DevDetailMode => {
  if (launchModeUsed || !DEV_DETAIL_AT_LAUNCH) return "view";
  if (devSampleId(DEV_DETAIL_AT_LAUNCH.sample) !== id) return "view";
  launchModeUsed = true;
  return DEV_DETAIL_AT_LAUNCH.mode;
};
