import { describe, expect, test } from "bun:test";
import type { Subscription } from "../../types/Subscription";
import {
  addMonths,
  buildMonthGrid,
  dayKey,
  dayLayers,
  getMonthPayments,
  groupByDay,
  listedPayments,
  monthPeriod,
  startOfMonth,
  summarizeMonth,
} from "../upcoming";

const RATES = { USD_KRW: 1450, USD_JPY: 150, lastUpdated: 0 };
const TODAY = new Date(2026, 10, 23); // Figma 기준일 2026-11-23 (월)
const NOV = new Date(2026, 10, 1);
const DEC = new Date(2026, 11, 1);

const sub = (
  serviceName: string,
  price: number,
  paymentDate: number | undefined,
  extra: Partial<Subscription> = {},
): Subscription => ({
  id: serviceName,
  userId: "local-user",
  serviceName,
  price,
  currency: "KRW",
  billingCycle: "monthly",
  paymentDate,
  createdAt: "2026-01-10T00:00:00.000Z",
  updatedAt: "2026-01-10T00:00:00.000Z",
  ...extra,
});

// Figma 결제 예정 샘플 (홈 default와 같은 6개)
const FIGMA = [
  sub("ChatGPT Plus", 20, 21, { currency: "USD", color: "#00C7BE" }),
  sub("YouTube Premium", 14900, 12, { color: "#FF2D55" }),
  sub("Netflix", 13500, 5, { color: "#FF3B30" }),
  sub("Spotify", 11990, 18, { color: "#34C759" }),
  sub("쿠팡 와우", 7890, 25, { color: "#FF9500" }),
  sub("iCloud+", 4400, 28, { color: "#007AFF" }),
];

const ctx = { today: TODAY, rates: RATES };
const days = (payments: { date: Date }[]) => payments.map((p) => p.date.getDate());

describe("buildMonthGrid", () => {
  test("2026년 11월: 1일이 일요일이라 앞 칸 없이 5주, 끝은 12/5", () => {
    const grid = buildMonthGrid(NOV);
    expect(grid.length).toBe(5);
    expect(grid[0][0].date).toEqual(new Date(2026, 10, 1));
    expect(grid[0][0].inMonth).toBe(true);
    expect(grid[4].map((d) => d.date.getDate())).toEqual([29, 30, 1, 2, 3, 4, 5]);
    expect(grid[4].map((d) => d.inMonth)).toEqual([true, true, false, false, false, false, false]);
  });

  test("2026년 12월: 11/29·11/30으로 시작해 1/2로 끝나는 5주", () => {
    const grid = buildMonthGrid(DEC);
    expect(grid.length).toBe(5);
    expect(grid[0].map((d) => d.date.getDate())).toEqual([29, 30, 1, 2, 3, 4, 5]);
    expect(grid[0][1].inMonth).toBe(false);
    expect(grid[4].map((d) => d.date.getDate())).toEqual([27, 28, 29, 30, 31, 1, 2]);
  });

  test("토요일에 시작하는 31일 달은 6주 (2026년 8월)", () => {
    const grid = buildMonthGrid(new Date(2026, 7, 1));
    expect(grid.length).toBe(6);
    expect(grid[0][6].date).toEqual(new Date(2026, 7, 1));
    expect(grid.every((w) => w.length === 7)).toBe(true);
  });

  test("일요일에 시작하는 28일 2월은 4주 (2026년 2월)", () => {
    expect(buildMonthGrid(new Date(2026, 1, 1)).length).toBe(4);
  });
});

describe("getMonthPayments", () => {
  test("11월 결제일: 5·12·18·21·25·28", () => {
    expect(days(getMonthPayments(FIGMA, NOV, ctx))).toEqual([5, 12, 18, 21, 25, 28]);
  });

  test("달러 결제는 원화로 환산해 합계에 넣음", () => {
    const chatgpt = getMonthPayments(FIGMA, DEC, ctx).find((p) => p.name === "ChatGPT Plus");
    expect(chatgpt?.amount).toBe(29000);
    expect(chatgpt?.price).toBe(20);
    expect(chatgpt?.currency).toBe("USD");
    expect(chatgpt?.daysUntil).toBe(28);
  });

  test("주간 결제는 한 달에 여러 번 (매주 수요일 → 11월 4·11·18·25)", () => {
    const weekly = sub("Weekly", 3000, undefined, { billingCycle: "weekly", paymentWeekday: 3 });
    expect(days(getMonthPayments([weekly], NOV, ctx))).toEqual([4, 11, 18, 25]);
  });

  test("31일 결제는 30일까지인 달의 마지막 날로", () => {
    const end = sub("End", 1000, 31);
    expect(days(getMonthPayments([end], NOV, ctx))).toEqual([30]);
    expect(days(getMonthPayments([end], DEC, ctx))).toEqual([31]);
    expect(days(getMonthPayments([end], new Date(2027, 1, 1), ctx))).toEqual([28]);
  });

  test("연간 결제는 등록한 달에만", () => {
    const yearly = sub("Yearly", 24000, 16, {
      billingCycle: "yearly",
      createdAt: "2025-12-03T00:00:00.000Z",
    });
    expect(getMonthPayments([yearly], NOV, ctx)).toEqual([]);
    expect(days(getMonthPayments([yearly], DEC, ctx))).toEqual([16]);
  });

  test("등록한 달보다 앞선 결제는 만들지 않음 (등록한 달의 지난 결제일은 남김)", () => {
    const fresh = sub("Fresh", 5000, 5, { createdAt: "2026-11-20T03:00:00.000Z" });
    expect(getMonthPayments([fresh], new Date(2026, 9, 1), ctx)).toEqual([]);
    const nov = getMonthPayments([fresh], NOV, ctx);
    expect(days(nov)).toEqual([5]);
    expect(nov[0].daysUntil).toBe(-18);
  });

  test("같은 날은 금액 큰 순, 색이 없으면 sub-gray", () => {
    const a = sub("A", 1000, 26);
    const b = sub("B", 9000, 26, { color: "#007AFF" });
    const list = getMonthPayments([a, b], NOV, ctx);
    expect(list.map((p) => p.name)).toEqual(["B", "A"]);
    expect(list[1].color).toBe("#8E8E93");
    expect(groupByDay(list).get(dayKey(new Date(2026, 10, 26)))?.length).toBe(2);
  });

  test("금액이 잘못된 구독은 뺌", () => {
    expect(getMonthPayments([sub("Bad", Number.NaN, 25)], NOV, ctx)).toEqual([]);
  });
});

describe("summarizeMonth (요약 줄)", () => {
  test("이번 달: 오늘부터 남은 결제 ₩12,290 · 2건", () => {
    const summary = summarizeMonth(getMonthPayments(FIGMA, NOV, ctx), NOV, TODAY);
    expect(summary).toEqual({ period: "current", total: 12290, count: 2 });
  });

  test("오늘 결제도 남은 결제에 넣음", () => {
    const today = new Date(2026, 10, 25);
    const summary = summarizeMonth(
      getMonthPayments(FIGMA, NOV, { today, rates: RATES }),
      NOV,
      today,
    );
    expect(summary).toEqual({ period: "current", total: 12290, count: 2 });
  });

  test("다음 달: 그 달 전체 ₩81,680 · 6건", () => {
    const summary = summarizeMonth(getMonthPayments(FIGMA, DEC, ctx), DEC, TODAY);
    expect(summary).toEqual({ period: "future", total: 81680, count: 6 });
  });

  test("지난 달: 그 달 전체", () => {
    const oct = new Date(2026, 9, 1);
    const summary = summarizeMonth(getMonthPayments(FIGMA, oct, ctx), oct, TODAY);
    expect(summary).toEqual({ period: "past", total: 81680, count: 6 });
  });

  test("monthPeriod는 해가 바뀌어도 달 차이로 판단", () => {
    expect(monthPeriod(new Date(2027, 0, 1), TODAY)).toBe("future");
    expect(monthPeriod(new Date(2025, 11, 1), TODAY)).toBe("past");
    expect(monthPeriod(addMonths(startOfMonth(TODAY), 0), TODAY)).toBe("current");
  });
});

describe("listedPayments (달력 아래 목록)", () => {
  const names = (payments: readonly { name: string }[]) => payments.map((p) => p.name);
  const nov = getMonthPayments(FIGMA, NOV, ctx);

  test("이번 달: 오늘부터 남은 결제만 (요약 줄과 같은 기준)", () => {
    expect(names(listedPayments(nov, NOV, TODAY, null))).toEqual(["쿠팡 와우", "iCloud+"]);
    expect(listedPayments(nov, NOV, TODAY, null).length).toBe(
      summarizeMonth(nov, NOV, TODAY).count,
    );
  });

  test("다른 달: 그 달 전체", () => {
    const dec = getMonthPayments(FIGMA, DEC, ctx);
    expect(listedPayments(dec, DEC, TODAY, null).length).toBe(6);
  });

  test("날을 고르면 그날 결제만. 지난 날도 볼 수 있음", () => {
    expect(names(listedPayments(nov, NOV, TODAY, new Date(2026, 10, 5)))).toEqual(["Netflix"]);
    expect(listedPayments(nov, NOV, TODAY, new Date(2026, 10, 26))).toEqual([]);
  });
});

describe("dayLayers (결제일 칸의 색 층)", () => {
  const pays = (...colors: string[]) => colors.map((color) => ({ color }));

  test("세 개까지는 결제마다 한 층", () => {
    expect(dayLayers(pays("a"))).toEqual(["a"]);
    expect(dayLayers(pays("a", "b", "c"))).toEqual(["a", "b", "c"]);
  });

  test("네 개부터는 두 층과 나머지 한 층 (홈 블록과 같은 규칙)", () => {
    expect(dayLayers(pays("a", "b", "c", "d"))).toEqual(["a", "b", null]);
  });

  test("결제가 없으면 층도 없음", () => {
    expect(dayLayers([])).toEqual([]);
  });
});
