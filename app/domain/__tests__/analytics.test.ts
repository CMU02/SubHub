import { describe, expect, test } from "bun:test";
import type { Subscription } from "../../types/Subscription";
import { andParticle, hasFinalConsonant, subjectParticle } from "../../utils/koreanParticle";
import {
  buildAnalyticsModel,
  buildInsight,
  buildShareChart,
  findFenceIndex,
  normalizeCategory,
} from "../analytics";
import { buildHomeModel } from "../home";

const RATES = { USD_KRW: 1450, USD_JPY: 150, lastUpdated: 0 };

const sub = (
  id: string,
  price: number,
  category: string | undefined,
  extra: Partial<Subscription> = {},
): Subscription => ({
  id,
  userId: "local-user",
  serviceName: id,
  category,
  price,
  currency: "KRW",
  billingCycle: "monthly",
  paymentDate: 1,
  color: "#007AFF",
  createdAt: "2026-01-10T00:00:00.000Z",
  updatedAt: "2026-01-10T00:00:00.000Z",
  ...extra,
});

// Figma 분석 시안과 같은 6개 (환율 1,450원/$)
const FIGMA = [
  sub("iCloud+", 4400, "cloud", { color: "#007AFF" }),
  sub("Netflix", 13500, "streaming", { color: "#FF3B30" }),
  sub("ChatGPT Plus", 20, "productivity", { currency: "USD", color: "#00C7BE" }),
  sub("쿠팡 와우", 7890, "shopping", { color: "#FF9500" }),
  sub("YouTube Premium", 14900, "streaming", { color: "#FF2D55" }),
  sub("Spotify", 11990, "music", { color: "#34C759" }),
];

const build = (subs: Subscription[]) => buildAnalyticsModel(subs, { rates: RATES });

describe("구독별 (Figma 시안)", () => {
  const model = build(FIGMA);
  const { items, fenceIndex, insight } = model.bySubscription;

  test("이번 달 ₩81,680 · 연간 ₩980,160, 홈 합계와 같음", () => {
    expect(model.monthly).toBe(81680);
    expect(model.yearly).toBe(980160);
    const home = buildHomeModel(FIGMA, { today: new Date(2026, 10, 23), rates: RATES });
    expect(model.monthly).toBe(home.monthly);
    expect(model.foreignCurrencies).toEqual(["USD"]);
  });

  test("비싼 순, 35/18/17/15/10/5, 누적 35/53/70/85/95/100", () => {
    expect(items.map((i) => i.subscription.serviceName)).toEqual([
      "ChatGPT Plus",
      "YouTube Premium",
      "Netflix",
      "Spotify",
      "쿠팡 와우",
      "iCloud+",
    ]);
    expect(items.map((i) => i.share)).toEqual([35, 18, 17, 15, 10, 5]);
    expect(items.map((i) => i.cumulative)).toEqual([35, 53, 70, 85, 95, 100]);
  });

  test("외화 행은 원래 통화 금액과 원화 환산을 함께 가짐", () => {
    expect(items[0].currency).toBe("USD");
    expect(items[0].monthlyPrice).toBe(20);
    expect(items[0].monthly).toBe(29000);
  });

  test("울타리는 Netflix(누적 70%) 다음, 인사이트는 상위 3개가 70%", () => {
    expect(fenceIndex).toBe(2);
    expect(insight).toEqual({ count: 3, percent: 70, reachesFence: true });
  });
});

describe("카테고리별 (Figma 시안)", () => {
  const { items, fenceIndex, insight } = build(FIGMA).byCategory;

  test("생산성 35 · 스트리밍 35 · 음악 15 · 쇼핑 10 · 클라우드 5", () => {
    expect(items.map((i) => i.category)).toEqual([
      "productivity",
      "streaming",
      "music",
      "shopping",
      "cloud",
    ]);
    expect(items.map((i) => Math.round(i.monthly))).toEqual([29000, 28400, 11990, 7890, 4400]);
    expect(items.map((i) => i.share)).toEqual([35, 35, 15, 10, 5]);
    expect(items.map((i) => i.cumulative)).toEqual([35, 70, 85, 95, 100]);
  });

  test("여러 구독이 든 카테고리는 금액 순으로 구독 색을 가짐", () => {
    const streaming = items[1];
    expect(streaming.members.map((m) => m.name)).toEqual(["YouTube Premium", "Netflix"]);
    expect(streaming.members.map((m) => m.color)).toEqual(["#FF2D55", "#FF3B30"]);
  });

  test("울타리는 스트리밍 다음, 인사이트는 상위 2개가 70%", () => {
    expect(fenceIndex).toBe(1);
    expect(insight).toEqual({ count: 2, percent: 70, reachesFence: true });
  });
});

describe("경계", () => {
  test("구독이 없으면 빈 순위", () => {
    const model = build([]);
    expect(model.count).toBe(0);
    expect(model.monthly).toBe(0);
    expect(model.bySubscription).toEqual({ items: [], fenceIndex: null, insight: null });
    expect(model.byCategory).toEqual({ items: [], fenceIndex: null, insight: null });
  });

  test("구독 1개: 100%, 울타리·인사이트 없음", () => {
    const { items, fenceIndex, insight } = build([
      sub("Netflix", 13500, "streaming"),
    ]).bySubscription;
    expect(items.map((i) => [i.share, i.cumulative])).toEqual([[100, 100]]);
    expect(fenceIndex).toBeNull();
    expect(insight).toBeNull();
  });

  test("모두 같은 금액 4개: 이름 순으로 늘 같은 순서, 상위 3개가 75%", () => {
    const subs = ["d", "b", "a", "c"].map((id) => sub(id, 1000, "other"));
    const { items, fenceIndex, insight } = build(subs).bySubscription;
    expect(items.map((i) => i.key)).toEqual(["a", "b", "c", "d"]);
    expect(items.map((i) => i.share)).toEqual([25, 25, 25, 25]);
    expect(fenceIndex).toBe(2);
    expect(insight).toEqual({ count: 3, percent: 75, reachesFence: true });
  });

  test("고르게 퍼진 10개: 70%까지 7개라 상위 3개의 비율(30%)로 대신 말함", () => {
    const subs = Array.from({ length: 10 }, (_, i) => sub(`s${i}`, 5000, "other"));
    const { fenceIndex, insight } = build(subs).bySubscription;
    expect(fenceIndex).toBe(6);
    expect(insight).toEqual({ count: 3, percent: 30, reachesFence: false });
  });

  test("2개 60/40: 울타리는 마지막 행 뒤라 없음, 가장 비싼 1개가 60%", () => {
    const { fenceIndex, insight } = build([
      sub("a", 6000, "music"),
      sub("b", 4000, "music"),
    ]).bySubscription;
    expect(fenceIndex).toBeNull();
    expect(insight).toEqual({ count: 1, percent: 60, reachesFence: false });
  });

  test("금액이 모두 0이면 비율 0, 울타리·인사이트 없음", () => {
    const { items, fenceIndex, insight } = build([
      sub("a", 0, "music"),
      sub("b", 0, "cloud"),
    ]).bySubscription;
    expect(items.map((i) => [i.share, i.cumulative])).toEqual([
      [0, 0],
      [0, 0],
    ]);
    expect(fenceIndex).toBeNull();
    expect(insight).toBeNull();
  });

  test("0원 구독은 맨 뒤 0%", () => {
    const { items } = build([sub("free", 0, "other"), sub("paid", 9900, "music")]).bySubscription;
    expect(items.map((i) => [i.key, i.share])).toEqual([
      ["paid", 100],
      ["free", 0],
    ]);
  });

  test("잘못된 금액(음수·NaN)은 빼고 셈", () => {
    const model = build([
      sub("a", -1, "music"),
      sub("b", Number.NaN, "music"),
      sub("c", 500, "music"),
    ]);
    expect(model.count).toBe(1);
    expect(model.monthly).toBe(500);
  });

  test("연간·주간 결제는 월 환산 금액으로 순위를 매김", () => {
    const { items } = build([
      sub("monthly", 4400, "cloud"),
      sub("yearly", 120000, "other", { billingCycle: "yearly" }),
      sub("weekly", 3000, "other", { billingCycle: "weekly" }),
    ]).bySubscription;
    expect(items.map((i) => i.key)).toEqual(["weekly", "yearly", "monthly"]);
    expect(items[1].monthlyPrice).toBe(10000);
    expect(items[1].cycle).toBe("yearly");
    expect(items[0].monthly).toBeCloseTo(13000);
  });

  test("울타리는 보이는 누적 비율 기준 (정확한 값 69.6%도 70%로 보이면 그 행 다음)", () => {
    const { items, fenceIndex } = build([
      sub("a", 696, "music"),
      sub("b", 304, "cloud"),
    ]).bySubscription;
    expect(items[0].cumulative).toBe(70);
    expect(fenceIndex).toBe(0);
  });

  test("카테고리 10개 초과: 모두 따로 묶이고 비율 합은 100", () => {
    const subs = Array.from({ length: 12 }, (_, i) => sub(`s${i}`, 1000 + i * 37, `카테고리${i}`));
    const { items } = build(subs).byCategory;
    expect(items).toHaveLength(12);
    expect(items.every((i) => !i.known)).toBe(true);
    expect(items.reduce((s, i) => s + i.share, 0)).toBe(100);
    expect(items[items.length - 1].cumulative).toBe(100);
  });

  test("카테고리 정리: 대소문자·빈 값·직접 입력", () => {
    expect(normalizeCategory("Streaming")).toEqual({ key: "streaming", known: true });
    expect(normalizeCategory("  ")).toEqual({ key: "other", known: true });
    expect(normalizeCategory(undefined)).toEqual({ key: "other", known: true });
    expect(normalizeCategory(" 게임 ")).toEqual({ key: "게임", known: false });
    const { items } = build([
      sub("a", 100, "Music"),
      sub("b", 100, "music"),
      sub("c", 100, ""),
    ]).byCategory;
    expect(items.map((i) => [i.category, i.members.length])).toEqual([
      ["music", 2],
      ["other", 1],
    ]);
  });
});

describe("울타리·인사이트 규칙", () => {
  test("마지막 행에서야 70%면 울타리 없음", () => {
    expect(findFenceIndex([40, 100], 10)).toBeNull();
    expect(findFenceIndex([80, 100], 10)).toBe(0);
    expect(findFenceIndex([0, 0], 0)).toBeNull();
  });

  test("70%까지 3개를 넘으면 상위 3개로 대신 말함", () => {
    expect(buildInsight([20, 40, 60, 75, 100], 3, 1)).toEqual({
      count: 3,
      percent: 60,
      reachesFence: false,
    });
    expect(buildInsight([72, 100], 0, 1)).toEqual({ count: 1, percent: 72, reachesFence: true });
  });
});

describe("비율 막대", () => {
  const chartOf = (subs: Subscription[]) => {
    const model = build(subs);
    return buildShareChart(model.bySubscription, model.monthly, model.display);
  };

  test("시안: 상위 3개 ₩57,400, 나머지 ₩24,280 (더하면 월 합계)", () => {
    const chart = chartOf(FIGMA);
    expect(chart?.bars.map((b) => b.share)).toEqual([35, 18, 17, 15, 10, 5]);
    expect(chart?.bars.map((b) => b.leading)).toEqual([true, true, true, false, false, false]);
    expect(chart?.bars[0].ratio).toBe(1);
    expect(chart?.bars[5].ratio).toBeCloseTo(4400 / 29000);
    expect(chart?.leading).toEqual({ count: 3, amount: 57400 });
    expect(chart?.rest).toEqual({ count: 3, amount: 24280 });
  });

  test("카테고리: 상위 2개", () => {
    const model = build(FIGMA);
    const chart = buildShareChart(model.byCategory, model.monthly, model.display);
    expect(chart?.leading).toEqual({ count: 2, amount: 57400 });
    expect(chart?.bars).toHaveLength(5);
  });

  test("8개부터는 6개와 나머지 묶음, 비율 합은 100", () => {
    const chart = chartOf(Array.from({ length: 10 }, (_, i) => sub(`s${i}`, 8000, "music")));
    expect(chart?.bars).toHaveLength(7);
    expect(chart?.bars[6]).toEqual({
      key: "folded",
      item: null,
      folded: 4,
      share: 40,
      ratio: 1,
      leading: false,
    });
    expect(chart?.bars.reduce((sum, b) => sum + b.share, 0)).toBe(100);
    expect(chart?.leading).toEqual({ count: 3, amount: 24000 });
    expect(chart?.rest).toEqual({ count: 7, amount: 56000 });
    expect(
      chartOf(Array.from({ length: 7 }, (_, i) => sub(`s${i}`, 1000, "music")))?.bars[6].item,
    ).not.toBeNull();
  });

  test("0원 구독은 막대에서 빼고, 비교할 것이 없으면 막대도 없음", () => {
    expect(
      chartOf([sub("a", 6000, "music"), sub("b", 4000, "music"), sub("free", 0, "music")])?.bars,
    ).toHaveLength(2);
    expect(chartOf([sub("a", 6000, "music"), sub("free", 0, "music")])).toBeNull();
    expect(chartOf([sub("a", 6000, "music")])).toBeNull();
    expect(chartOf([])).toBeNull();
  });

  test("상위 묶음이 막대 전부면 나머지는 없음", () => {
    const chart = chartOf([
      ...["a", "b", "c"].map((id) => sub(id, 1000, "music")),
      sub("free", 0, "music"),
    ]);
    expect(chart?.leading.count).toBe(3);
    expect(chart?.rest).toBeNull();
  });
});

describe("한국어 조사", () => {
  test("받침에 따라 이/가, 과/와", () => {
    expect(hasFinalConsonant("생산성")).toBe(true);
    expect(hasFinalConsonant("클라우드")).toBe(false);
    expect(subjectParticle("스트리밍")).toBe("이");
    expect(subjectParticle("클라우드")).toBe("가");
    expect(andParticle("생산성")).toBe("과");
    expect(andParticle("기타")).toBe("와");
  });

  test("한글이 아니면 고르지 않음", () => {
    expect(hasFinalConsonant("AI")).toBeNull();
    expect(subjectParticle("2024")).toBeNull();
    expect(andParticle("")).toBeNull();
  });
});
