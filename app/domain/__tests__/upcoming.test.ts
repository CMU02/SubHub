import { describe, expect, test } from "bun:test";
import {
  addMonths,
  buildMonthGrid,
  dayKey,
  defaultSelectedDate,
  getMonthPayments,
  groupByDay,
  monthPeriod,
  paymentStatus,
  selectedWeekRoute,
  startOfMonth,
  summarizeMonth,
} from "../upcoming";
import type { Subscription } from "../../types/Subscription";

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
    expect(chatgpt?.amountKrw).toBe(29000);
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
    expect(summary).toEqual({ period: "current", totalKrw: 12290, count: 2 });
  });

  test("오늘 결제도 남은 결제에 넣음", () => {
    const today = new Date(2026, 10, 25);
    const summary = summarizeMonth(
      getMonthPayments(FIGMA, NOV, { today, rates: RATES }),
      NOV,
      today,
    );
    expect(summary).toEqual({ period: "current", totalKrw: 12290, count: 2 });
  });

  test("다음 달: 그 달 전체 ₩81,680 · 6건", () => {
    const summary = summarizeMonth(getMonthPayments(FIGMA, DEC, ctx), DEC, TODAY);
    expect(summary).toEqual({ period: "future", totalKrw: 81680, count: 6 });
  });

  test("지난 달: 그 달 전체", () => {
    const oct = new Date(2026, 9, 1);
    const summary = summarizeMonth(getMonthPayments(FIGMA, oct, ctx), oct, TODAY);
    expect(summary).toEqual({ period: "past", totalKrw: 81680, count: 6 });
  });

  test("monthPeriod는 해가 바뀌어도 달 차이로 판단", () => {
    expect(monthPeriod(new Date(2027, 0, 1), TODAY)).toBe("future");
    expect(monthPeriod(new Date(2025, 11, 1), TODAY)).toBe("past");
    expect(monthPeriod(addMonths(startOfMonth(TODAY), 0), TODAY)).toBe("current");
  });
});

describe("defaultSelectedDate", () => {
  test("이번 달: 가장 가까운 결제일 (11/25)", () => {
    const d = defaultSelectedDate(getMonthPayments(FIGMA, NOV, ctx), NOV, TODAY);
    expect(d).toEqual(new Date(2026, 10, 25));
  });

  test("이번 달에 남은 결제가 없으면 오늘", () => {
    const early = [sub("Early", 1000, 3)];
    const d = defaultSelectedDate(getMonthPayments(early, NOV, ctx), NOV, TODAY);
    expect(d).toEqual(TODAY);
  });

  test("다른 달: 첫 결제일, 없으면 1일", () => {
    expect(defaultSelectedDate(getMonthPayments(FIGMA, DEC, ctx), DEC, TODAY)).toEqual(
      new Date(2026, 11, 5),
    );
    expect(defaultSelectedDate([], DEC, TODAY)).toEqual(DEC);
  });
});

describe("paymentStatus", () => {
  test("지난 결제 / 오늘 / D-7까지 곧 결제 / 그 뒤는 다음 주기", () => {
    expect(paymentStatus(-1)).toBe("past");
    expect(paymentStatus(0)).toBe("today");
    expect(paymentStatus(2)).toBe("soon");
    expect(paymentStatus(7)).toBe("soon");
    expect(paymentStatus(8)).toBe("later");
    expect(paymentStatus(28)).toBe("later");
  });
});

describe("selectedWeekRoute (선택한 주의 노선 구간)", () => {
  const novGrid = buildMonthGrid(NOV);
  const novByDay = groupByDay(getMonthPayments(FIGMA, NOV, ctx));

  test("오늘(23일, 월)이 있는 주: 오늘 링에서 28일까지, 정류장은 25·28", () => {
    expect(selectedWeekRoute(novGrid[3], novByDay, TODAY)).toEqual({
      startCol: 1,
      endCol: 6,
      fromToday: true,
      stopCols: [3, 6],
    });
  });

  test("오늘이 없는 다음 달 주: 첫 결제일(21)에서 마지막 결제일(25)까지", () => {
    const decGrid = buildMonthGrid(DEC);
    const decByDay = groupByDay(getMonthPayments(FIGMA, DEC, ctx));
    expect(selectedWeekRoute(decGrid[3], decByDay, TODAY)).toEqual({
      startCol: 1,
      endCol: 5,
      fromToday: false,
      stopCols: [1, 5],
    });
  });

  test("결제일이 하나뿐인 다음 주는 선 없이 링 하나", () => {
    const decGrid = buildMonthGrid(DEC);
    const decByDay = groupByDay(getMonthPayments(FIGMA, DEC, ctx));
    expect(selectedWeekRoute(decGrid[0], decByDay, TODAY)).toEqual({
      startCol: 6,
      endCol: 6,
      fromToday: false,
      stopCols: [6],
    });
  });

  test("지난 주는 구간 없음 (지난 결제일은 잇지 않음)", () => {
    expect(selectedWeekRoute(novGrid[2], novByDay, TODAY)).toBeNull();
  });

  test("앞뒤 달 칸의 결제일은 잇지 않음 (11월 마지막 주의 12/5)", () => {
    expect(selectedWeekRoute(novGrid[4], novByDay, TODAY)).toBeNull();
  });

  test("오늘이 결제일이면 오늘 링에서 시작해 오늘에도 정류장", () => {
    const today = new Date(2026, 10, 25);
    const byDay = groupByDay(getMonthPayments(FIGMA, NOV, { today, rates: RATES }));
    expect(selectedWeekRoute(novGrid[3], byDay, today)).toEqual({
      startCol: 3,
      endCol: 6,
      fromToday: true,
      stopCols: [3, 6],
    });
  });
});
