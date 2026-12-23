// 분석 화면 데이터 모델: 표시 통화로 환산한 월 금액 기준 비싼 순 순위(구독별·카테고리별), 비율·누적 비율, 한 줄 인사이트, 비율 막대.
// 화면과 무관한 순수 함수 (DESIGN.md Components → Analytics Shares)

import type { ExchangeRates } from "../types/Currency";
import type { Subscription } from "../types/Subscription";
import { CATEGORY_VALUES } from "../utils/subscriptionOptions";
import { normalizeBillingCycle, type SubscriptionBillingCycle, toMonthlyAmount } from "./billing";
import { convertMoney, DEFAULT_DISPLAY_CURRENCY, type DisplayCurrency, roundMoney } from "./money";
import { cumulativePercents, largestRemainderPercents } from "./shares";

/** 상위 n개를 가르는 누적 비율 (%) */
export const FENCE_PERCENT = 70;
/** 인사이트가 "상위 n개"로 말하는 최대 개수. 이보다 많아야 70%에 닿으면 상위 이만큼의 비율을 말함 */
export const INSIGHT_MAX_TOP = 3;

const FALLBACK_COLOR = "#8E8E93";
/** 카테고리가 비어 있으면 "기타"로 묶음 */
export const OTHER_CATEGORY = "other";

/** 순위 행의 한 구독 (카테고리 행이면 그 카테고리에 든 구독들) */
export interface RankMember {
  id: string;
  name: string;
  color: string;
  monthly: number;
}

interface RankBase {
  key: string;
  /** 표시 통화 월 환산 (반올림 전, 정렬·비율 계산용) */
  monthly: number;
  /** 화면에 보이는 비율 (최대잉여 반올림, 합 100) */
  share: number;
  /** 화면에 보이는 비율을 앞에서부터 더한 값 */
  cumulative: number;
  /** 금액 큰 순 */
  members: RankMember[];
}

export interface SubscriptionRank extends RankBase {
  subscription: Subscription;
  currency: string;
  cycle: SubscriptionBillingCycle;
  /** 원래 통화의 월 환산 금액 */
  monthlyPrice: number;
}

export interface CategoryRank extends RankBase {
  /** 알려진 카테고리면 CATEGORY_VALUES 값, 직접 입력한 카테고리면 입력값 그대로 */
  category: string;
  known: boolean;
}

export interface Insight {
  /** "상위 n개"의 n */
  count: number;
  /** 상위 n개의 누적 비율 (화면에 보이는 값) */
  percent: number;
  /** n개가 70%에 닿았는지. false면 분포가 고르게 퍼진 경우의 대체 문장 */
  reachesFence: boolean;
}

export interface Ranking<T extends RankBase> {
  items: T[];
  /** 여기까지가 70%인 행 (인사이트의 "상위 n개"를 정함). 없으면 null (마지막 행이거나 합계가 0) */
  fenceIndex: number | null;
  insight: Insight | null;
}

export interface AnalyticsModel {
  count: number;
  /** 합계를 보여 주는 통화 */
  display: DisplayCurrency;
  /** 표시 통화 월 합계 (표시 통화 자릿수로 반올림) */
  monthly: number;
  yearly: number;
  /** 합계에 들어간 표시 통화 외 통화 (FX 안내용) */
  foreignCurrencies: string[];
  /** 환율이 없어 합계·순위에서 뺀 통화 */
  excludedCurrencies: string[];
  bySubscription: Ranking<SubscriptionRank>;
  byCategory: Ranking<CategoryRank>;
}

const validPrice = (sub: Subscription): boolean =>
  typeof sub.price === "number" && Number.isFinite(sub.price) && sub.price >= 0;

/** 금액 큰 순. 같으면 이름, 그다음 key 순으로 늘 같은 순서 */
const byAmountDesc =
  <T extends { monthly: number; key: string }>(name: (item: T) => string) =>
  (a: T, b: T): number =>
    b.monthly - a.monthly ||
    (name(a) < name(b) ? -1 : name(a) > name(b) ? 1 : 0) ||
    (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

/** 저장된 카테고리를 묶음 기준으로: 알려진 값은 소문자 키, 빈 값은 기타, 나머지는 입력값 그대로 */
export const normalizeCategory = (
  category: string | undefined,
): { key: string; known: boolean } => {
  const trimmed = category?.trim() ?? "";
  if (!trimmed) return { key: OTHER_CATEGORY, known: true };
  const lower = trimmed.toLowerCase();
  return (CATEGORY_VALUES as readonly string[]).includes(lower)
    ? { key: lower, known: true }
    : { key: trimmed, known: false };
};

/**
 * 상위 n개의 끝: 화면에 보이는 누적 비율이 처음 70% 이상이 되는 행.
 * 마지막 행이면 가를 것이 없으므로 없음. 합계가 0이어도 없음
 */
export const findFenceIndex = (cumulative: readonly number[], total: number): number | null => {
  if (total <= 0) return null;
  const index = cumulative.findIndex((c) => c >= FENCE_PERCENT);
  return index >= 0 && index < cumulative.length - 1 ? index : null;
};

/**
 * 인사이트 입력값.
 * - 상위 3개 이내가 70%에 닿고 그 뒤에 행이 남아 있으면: "상위 n개가 지출의 n%예요"
 * - 그렇지 않으면(고르게 퍼졌거나 행이 적음): 상위 min(3, 전체−1)개가 차지하는 비율을 그대로 말함
 * - 행이 1개 이하거나 합계가 0이면 말할 것이 없으므로 null
 */
export const buildInsight = (
  cumulative: readonly number[],
  fenceIndex: number | null,
  total: number,
): Insight | null => {
  if (total <= 0 || cumulative.length < 2) return null;
  if (fenceIndex != null && fenceIndex + 1 <= INSIGHT_MAX_TOP) {
    return { count: fenceIndex + 1, percent: cumulative[fenceIndex], reachesFence: true };
  }
  const count = Math.min(INSIGHT_MAX_TOP, cumulative.length - 1);
  return { count, percent: cumulative[count - 1], reachesFence: false };
};

/** 정렬된 금액 목록 → 비율·누적·70% 위치·인사이트 */
const rank = <T extends RankBase>(sorted: Omit<T, "share" | "cumulative">[]): Ranking<T> => {
  const amounts = sorted.map((item) => item.monthly);
  const total = amounts.reduce((sum, v) => sum + v, 0);
  const shares = largestRemainderPercents(amounts);
  const cumulative = cumulativePercents(shares);
  const items = sorted.map(
    (item, i) =>
      ({
        ...item,
        share: shares[i],
        cumulative: cumulative[i],
      }) as T,
  );
  const fenceIndex = findFenceIndex(cumulative, total);
  return { items, fenceIndex, insight: buildInsight(cumulative, fenceIndex, total) };
};

export interface BuildAnalyticsOptions {
  rates: ExchangeRates;
  /** 합계·순위 금액의 통화. 생략하면 원화 (비율은 통화와 무관) */
  display?: DisplayCurrency;
}

export const buildAnalyticsModel = (
  subscriptions: readonly Subscription[],
  { rates, display = DEFAULT_DISPLAY_CURRENCY }: BuildAnalyticsOptions,
): AnalyticsModel => {
  const subs = subscriptions.filter(validPrice);
  const currencyOf = (sub: Subscription) => (sub.currency || "KRW").toUpperCase();
  // 환율이 없는 통화의 구독은 금액을 비교할 수 없으므로 순위에서 뺌 (환율 안내에 따로 알림)
  const convertible = (sub: Subscription) =>
    convertMoney(1, currencyOf(sub), display, rates) != null;

  const subRows = subs
    .filter(convertible)
    .map((sub) => {
      const currency = currencyOf(sub);
      const monthly = toMonthlyAmount(
        convertMoney(sub.price, currency, display, rates) ?? 0,
        sub.billingCycle,
      );
      return {
        key: sub.id,
        subscription: sub,
        currency,
        cycle: normalizeBillingCycle(sub.billingCycle),
        monthlyPrice: toMonthlyAmount(sub.price, sub.billingCycle),
        monthly,
        members: [
          { id: sub.id, name: sub.serviceName, color: sub.color || FALLBACK_COLOR, monthly },
        ],
      };
    })
    .sort(byAmountDesc((row) => row.subscription.serviceName));

  // 카테고리별: 금액 순으로 정렬된 구독을 차례로 담으므로 각 카테고리의 구독도 금액 순
  const groups = new Map<string, Omit<CategoryRank, "share" | "cumulative">>();
  for (const row of subRows) {
    const { key, known } = normalizeCategory(row.subscription.category);
    const group = groups.get(key) ?? { key, category: key, known, monthly: 0, members: [] };
    group.monthly += row.monthly;
    group.members.push(row.members[0]);
    groups.set(key, group);
  }
  const categoryRows = [...groups.values()].sort(byAmountDesc((row) => row.category));

  // 표시 금액과 맞도록 월 합계를 표시 통화 자릿수로 반올림한 뒤 연간은 그 12배 (홈과 같은 규칙)
  const monthly = roundMoney(
    subRows.reduce((sum, r) => sum + r.monthly, 0),
    display,
  );
  const currencies = [...new Set(subs.map(currencyOf))].filter((c) => c !== display);

  return {
    count: subs.length,
    display,
    monthly,
    yearly: roundMoney(monthly * 12, display),
    foreignCurrencies: currencies.filter((c) => convertMoney(1, c, display, rates) != null),
    excludedCurrencies: currencies.filter((c) => convertMoney(1, c, display, rates) == null),
    bySubscription: rank<SubscriptionRank>(subRows),
    byCategory: rank<CategoryRank>(categoryRows),
  };
};

/** 막대를 이 수까지 그림. 넘으면 마지막 하나는 나머지를 묶은 막대 */
const MAX_BARS = 7;

export interface ShareBar<T extends RankBase> {
  key: string;
  /** 묶음 막대면 null */
  item: T | null;
  /** 묶음 막대에 든 개수. 묶음이 아니면 0 */
  folded: number;
  share: number;
  /** 막대 높이: 가장 큰 막대 대비 (0~1) */
  ratio: number;
  /** 인사이트가 말하는 상위 n개 */
  leading: boolean;
}

export interface ShareChart<T extends RankBase> {
  bars: ShareBar<T>[];
  leading: { count: number; amount: number };
  /** 상위 n개를 뺀 나머지. leading과 더하면 월 합계 */
  rest: { count: number; amount: number } | null;
}

/** 비율 막대 (DESIGN.md "Analytics Shares"). 돈이 나가는 항목이 둘 이상일 때만 있음 */
export const buildShareChart = <T extends RankBase>(
  ranking: Ranking<T>,
  monthly: number,
  display: DisplayCurrency,
): ShareChart<T> | null => {
  const paid = ranking.items.filter((item) => item.monthly > 0);
  if (paid.length < 2) return null;
  const alone = paid.length > MAX_BARS ? paid.slice(0, MAX_BARS - 1) : paid;
  const folded = paid.slice(alone.length);
  const sumOf = (items: readonly T[]) => items.reduce((sum, item) => sum + item.monthly, 0);
  const max = Math.max(paid[0].monthly, sumOf(folded));
  const count = Math.min(ranking.insight?.count ?? 1, alone.length);

  const bars: ShareBar<T>[] = alone.map((item, i) => ({
    key: item.key,
    item,
    folded: 0,
    share: item.share,
    ratio: item.monthly / max,
    leading: i < count,
  }));
  if (folded.length) {
    bars.push({
      key: "folded",
      item: null,
      folded: folded.length,
      share: folded.reduce((sum, item) => sum + item.share, 0),
      ratio: sumOf(folded) / max,
      leading: false,
    });
  }
  const amount = roundMoney(sumOf(paid.slice(0, count)), display);
  const restCount = paid.length - count;
  return {
    bars,
    leading: { count, amount },
    rest:
      restCount > 0 ? { count: restCount, amount: roundMoney(monthly - amount, display) } : null,
  };
};
