import { describe, expect, test } from "bun:test";
import type { Subscription } from "../../types/Subscription";
import { buildHomeModel, hasNonMonthlyCycle } from "../home";
import { convertMoney, formatKrw, formatMoney, formatNumber } from "../money";
import { relativeLuminance, tileGlyphTone } from "../tileGlyph";

const RATES = { USD_KRW: 1450, USD_JPY: 150, lastUpdated: 0 };
const TODAY = new Date(2026, 10, 23); // Figma 기준일 2026-11-23

const sub = (
  serviceName: string,
  price: number,
  paymentDate: number,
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

// Figma Home default 샘플
const FIGMA = [
  sub("ChatGPT Plus", 20, 21, { currency: "USD", category: "productivity" }),
  sub("YouTube Premium", 14900, 12),
  sub("Netflix", 13500, 5),
  sub("Spotify", 11990, 18),
  sub("쿠팡 와우", 7890, 25),
  sub("iCloud+", 4400, 28),
];

describe("money", () => {
  test("원화는 소수점 없이 쉼표", () => {
    expect(formatKrw(13500)).toBe("₩13,500");
    expect(formatKrw(980160)).toBe("₩980,160");
    expect(formatKrw(0)).toBe("₩0");
  });
  test("달러는 소수 둘째 자리까지", () => {
    expect(formatMoney(20, "USD")).toBe("$20.00");
    expect(formatMoney(1234.5, "usd")).toBe("$1,234.50");
  });
  test("엔·유로·모르는 통화", () => {
    expect(formatMoney(1200, "JPY")).toBe("¥1,200");
    expect(formatMoney(9.99, "EUR")).toBe("€9.99");
    expect(formatMoney(5, "GBP")).toBe("5.00 GBP");
  });
  test("formatNumber 반올림과 음수", () => {
    expect(formatNumber(81679.6)).toBe("81,680");
    expect(formatNumber(-1234)).toBe("-1,234");
    expect(formatNumber(-0.2)).toBe("0");
    expect(formatNumber(0)).toBe("0");
    expect(formatNumber(999)).toBe("999");
    expect(formatNumber(1000)).toBe("1,000");
    expect(formatNumber(123456)).toBe("123,456");
    expect(formatNumber(1234567.891, 2)).toBe("1,234,567.89");
    // 지수 표기로 바뀌는 큰 수와 숫자가 아닌 값에는 쉼표를 넣지 않음
    expect(formatNumber(1e21)).toBe("1e+21");
    expect(formatNumber(Number.NaN)).toBe("NaN");
  });
  test("원화 환산", () => {
    expect(convertMoney(20, "USD", "KRW", RATES)).toBe(29000);
    expect(convertMoney(1500, "JPY", "KRW", RATES)).toBe(14500);
    expect(convertMoney(7890, "KRW", "KRW", RATES)).toBe(7890);
  });
});

describe("tile glyph", () => {
  test("노선 색 10개: 밝은 4개는 짙은 글리프, 나머지 6개는 흰 글리프", () => {
    const light = ["#FF9500", "#34C759", "#00C7BE", "#FFD60A"];
    const dark = ["#FF3B30", "#FF2D55", "#007AFF", "#5856D6", "#AF52DE", "#8E8E93"];
    for (const c of light) expect(tileGlyphTone(c)).toBe("onLightTile");
    for (const c of dark) expect(tileGlyphTone(c)).toBe("onSub");
  });
  test("색이 없거나 잘못되면 흰 글리프", () => {
    expect(tileGlyphTone(undefined)).toBe("onSub");
    expect(tileGlyphTone("red")).toBe("onSub");
    expect(relativeLuminance("nope")).toBeNull();
  });
  test("임의의 사용자 색도 휘도로 판단", () => {
    expect(tileGlyphTone("#FFFFFF")).toBe("onLightTile");
    expect(tileGlyphTone("#000000")).toBe("onSub");
  });
});

describe("buildHomeModel (Figma default, 2026-11-23, 1,450원/$)", () => {
  const model = buildHomeModel(FIGMA, { today: TODAY, rates: RATES });

  test("이번 달 ₩81,680 · 연간 ₩980,160 · 다음 결제까지 2일", () => {
    expect(model.count).toBe(6);
    expect(model.monthly).toBe(81680);
    expect(model.yearly).toBe(980160);
    expect(model.nextDays).toBe(2);
    expect(model.todayTotal).toBe(0);
    expect(model.foreignCurrencies).toEqual(["USD"]);
  });

  test("목록은 결제일 순, 달러는 원화 환산을 함께", () => {
    expect(model.rows.map((r) => r.subscription.serviceName)).toEqual([
      "쿠팡 와우",
      "iCloud+",
      "Netflix",
      "YouTube Premium",
      "Spotify",
      "ChatGPT Plus",
    ]);
    expect(model.rows[0].converted).toBeNull();
    expect(model.rows[5].converted).toBe(29000);
    expect(model.rows[0].nextDate).toEqual(new Date(2026, 10, 25));
    expect(model.rows[0].daysUntil).toBe(2);
  });

  test("같은 날은 금액 순, 결제일을 모르는 구독은 맨 뒤", () => {
    const m = buildHomeModel(
      [
        sub("모름", 99000, 0, { paymentDate: undefined }),
        sub("작은", 1000, 25),
        sub("큰", 9000, 25),
      ],
      { today: TODAY, rates: RATES },
    );
    expect(m.rows.map((r) => r.subscription.serviceName)).toEqual(["큰", "작은", "모름"]);
    expect(m.rows[2].daysUntil).toBeNull();
    expect(m.rows[2].nextDate).toBeNull();
  });

  test("정류장은 실제 남은 일수", () => {
    const days = Object.fromEntries(model.payments.map((p) => [p.name, p.daysUntil]));
    expect(days).toEqual({
      "ChatGPT Plus": 28,
      "YouTube Premium": 19,
      Netflix: 12,
      Spotify: 25,
      "쿠팡 와우": 2,
      "iCloud+": 5,
    });
  });
});

describe("buildHomeModel 경계", () => {
  test("오늘 결제는 todayTotal에 합산", () => {
    const m = buildHomeModel([sub("쿠팡 와우", 7890, 23), sub("Netflix", 13500, 5)], {
      today: TODAY,
      rates: RATES,
    });
    expect(m.nextDays).toBe(0);
    expect(m.todayTotal).toBe(7890);
  });

  test("주간 결제는 30일 안에 여러 정류장, 월 금액은 52/12배", () => {
    // 2026-11-23은 월요일
    const weekly = sub("주간 신문", 1000, 0, { billingCycle: "weekly", paymentWeekday: 3 });
    const m = buildHomeModel([weekly], { today: TODAY, rates: RATES });
    expect(m.payments.map((p) => p.daysUntil)).toEqual([2, 9, 16, 23]);
    expect(new Set(m.payments.map((p) => p.id)).size).toBe(4);
    expect(m.payments.every((p) => p.subscriptionId === "주간 신문")).toBe(true);
    expect(m.monthly).toBe(Math.round((1000 * 52) / 12));
  });

  test("연간 결제는 12로 나눠 합산", () => {
    const m = buildHomeModel([sub("도메인", 24000, 10, { billingCycle: "yearly" })], {
      today: TODAY,
      rates: RATES,
    });
    expect(m.monthly).toBe(2000);
    expect(m.yearly).toBe(24000);
  });

  test("구독이 없으면 0과 null", () => {
    const m = buildHomeModel([], { today: TODAY, rates: RATES });
    expect(m).toMatchObject({
      count: 0,
      monthly: 0,
      yearly: 0,
      nextDays: null,
      rows: [],
      payments: [],
    });
  });

  test("요금 변경 표시는 id로", () => {
    const m = buildHomeModel(FIGMA, {
      today: TODAY,
      rates: RATES,
      changedIds: new Set(["iCloud+"]),
    });
    expect(m.rows.find((r) => r.subscription.id === "iCloud+")?.changed).toBe(true);
    expect(m.payments.find((p) => p.name === "iCloud+")?.changed).toBe(true);
    expect(m.payments.find((p) => p.name === "Netflix")?.changed).toBe(false);
  });

  test("새 정류장은 방금 추가한 구독의 가장 가까운 결제 한 번만", () => {
    const m = buildHomeModel(FIGMA, {
      today: TODAY,
      rates: RATES,
      newIds: new Set(["ChatGPT Plus"]),
    });
    expect(m.payments.filter((p) => p.isNew).map((p) => p.name)).toEqual(["ChatGPT Plus"]);
    const weekly = sub("주간 신문", 1000, 0, { billingCycle: "weekly", paymentWeekday: 3 });
    const w = buildHomeModel([weekly], {
      today: TODAY,
      rates: RATES,
      newIds: new Set(["주간 신문"]),
    });
    expect(w.payments.map((p) => !!p.isNew)).toEqual([true, false, false, false]);
  });
});

describe("월 환산 표시 (hasNonMonthlyCycle · monthlyEquivalent)", () => {
  test("빈 목록과 매월만 있으면 false", () => {
    expect(hasNonMonthlyCycle([])).toBe(false);
    expect(hasNonMonthlyCycle(FIGMA)).toBe(false);
  });

  test("연간·주간이 하나라도 있으면 true", () => {
    expect(
      hasNonMonthlyCycle([...FIGMA, sub("도메인", 24000, 10, { billingCycle: "yearly" })]),
    ).toBe(true);
    expect(
      hasNonMonthlyCycle([
        sub("주간 신문", 1000, 0, { billingCycle: "weekly", paymentWeekday: 3 }),
      ]),
    ).toBe(true);
    expect(hasNonMonthlyCycle([sub("도메인", 24000, 10, { billingCycle: "YEARLY" })])).toBe(true);
  });

  test("알 수 없는 주기·대소문자 다른 매월은 매월로 합산되므로 false", () => {
    expect(
      hasNonMonthlyCycle([
        sub("A", 1000, 1, { billingCycle: "Monthly" }),
        sub("B", 1000, 1, { billingCycle: "daily" }),
        sub("C", 1000, 1, { billingCycle: "" }),
      ]),
    ).toBe(false);
  });

  test("홈 모델: 매월만이면 false, 연간이 합계에 들어가면 true", () => {
    expect(buildHomeModel(FIGMA, { today: TODAY, rates: RATES }).monthlyEquivalent).toBe(false);
    expect(buildHomeModel([], { today: TODAY, rates: RATES }).monthlyEquivalent).toBe(false);
    const yearly = sub("도메인", 24000, 10, { billingCycle: "yearly" });
    expect(
      buildHomeModel([...FIGMA, yearly], { today: TODAY, rates: RATES }).monthlyEquivalent,
    ).toBe(true);
  });

  test("홈 모델: 합계에서 빠진 구독(잘못된 금액·환율 없는 통화)은 세지 않음", () => {
    const badPrice = sub("도메인", Number.NaN, 10, { billingCycle: "yearly" });
    expect(
      buildHomeModel([...FIGMA, badPrice], { today: TODAY, rates: RATES }).monthlyEquivalent,
    ).toBe(false);
    const noRate = sub("유로 연간", 120, 10, { billingCycle: "yearly", currency: "EUR" });
    expect(
      buildHomeModel([...FIGMA, noRate], { today: TODAY, rates: RATES }).monthlyEquivalent,
    ).toBe(false);
  });
});
