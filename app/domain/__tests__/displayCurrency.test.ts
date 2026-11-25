// 표시 통화(설정 → 통화): 환산·반올림·표기·합계, 환율 안내, 유로(환율이 없을 때 합계에서 뺌)
import { describe, expect, test } from "bun:test";
import type { Subscription } from "../../types/Subscription";
import { buildAnalyticsModel } from "../analytics";
import { buildHomeModel } from "../home";
import {
  canConvert,
  convertMoney,
  formatFigure,
  formatFxPair,
  formatMoney,
  fxPairs,
  parseDisplayCurrency,
  roundMoney,
  unitsPerUsd,
} from "../money";
import { getMonthPayments, summarizeMonth } from "../upcoming";

// Figma 기준 환율 1,450원/$, 150엔/$ (유로 환율 없음 = 예전 캐시)
const RATES = { USD_KRW: 1450, USD_JPY: 150, lastUpdated: 0 };
// 유로 환율이 있는 응답 (1달러 = 0.92유로)
const RATES_EUR = { ...RATES, USD_EUR: 0.92 };
const TODAY = new Date(2026, 10, 23);
const NOV = new Date(2026, 10, 1);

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

// Figma Home default: 원화 5개(₩52,680) + ChatGPT Plus $20
const FIGMA = [
  sub("ChatGPT Plus", 20, 21, { currency: "USD", category: "productivity" }),
  sub("YouTube Premium", 14900, 12, { category: "streaming" }),
  sub("Netflix", 13500, 5, { category: "streaming" }),
  sub("Spotify", 11990, 18, { category: "music" }),
  sub("쿠팡 와우", 7890, 25, { category: "shopping" }),
  sub("iCloud+", 4400, 28, { category: "cloud" }),
];
const EURO = sub("Le Monde", 10, 24, { currency: "EUR" });

describe("환산", () => {
  test("달러를 거쳐 원·달러·엔 사이를 환산", () => {
    expect(convertMoney(20, "USD", "KRW", RATES)).toBe(29000);
    expect(convertMoney(29000, "KRW", "USD", RATES)).toBe(20);
    expect(convertMoney(1500, "JPY", "KRW", RATES)).toBe(14500);
    expect(convertMoney(14500, "KRW", "JPY", RATES)).toBe(1500);
    expect(convertMoney(20, "USD", "JPY", RATES)).toBe(3000);
    expect(convertMoney(3000, "JPY", "USD", RATES)).toBe(20);
  });
  test("같은 통화는 그대로 (환율이 없어도)", () => {
    expect(convertMoney(10, "EUR", "eur", RATES)).toBe(10);
    expect(convertMoney(13500, "krw", "KRW", RATES)).toBe(13500);
  });
  test("유로: 환율이 있으면 환산", () => {
    expect(unitsPerUsd("EUR", RATES_EUR)).toBe(0.92);
    expect(convertMoney(9.2, "EUR", "USD", RATES_EUR)).toBeCloseTo(10, 10);
    expect(convertMoney(9.2, "EUR", "KRW", RATES_EUR)).toBeCloseTo(14500, 6);
  });
  test("유로·모르는 통화: 환율이 없으면 null (예전처럼 달러로 취급하지 않음)", () => {
    expect(unitsPerUsd("EUR", RATES)).toBeNull();
    expect(convertMoney(10, "EUR", "KRW", RATES)).toBeNull();
    expect(convertMoney(10, "GBP", "USD", RATES_EUR)).toBeNull();
    expect(canConvert("EUR", "KRW", RATES)).toBe(false);
    expect(canConvert("EUR", "KRW", RATES_EUR)).toBe(true);
  });
  test("잘못된 환율(0·음수·NaN)은 없는 것으로", () => {
    expect(convertMoney(1, "USD", "KRW", { ...RATES, USD_KRW: 0 })).toBeNull();
    expect(convertMoney(1, "USD", "JPY", { ...RATES, USD_JPY: Number.NaN })).toBeNull();
    expect(convertMoney(1, "EUR", "USD", { ...RATES, USD_EUR: -1 })).toBeNull();
  });
});

describe("반올림·표기", () => {
  test("원·엔은 1 단위, 달러는 센트로 반올림", () => {
    expect(roundMoney(81679.6, "KRW")).toBe(81680);
    expect(roundMoney(8449.655, "JPY")).toBe(8450);
    expect(roundMoney(56.3310344, "USD")).toBe(56.33);
    expect(roundMoney(1.005, "USD")).toBe(1.01);
  });
  test("₩13,500 / $20.00 / ¥1,500", () => {
    expect(formatMoney(13500, "KRW")).toBe("₩13,500");
    expect(formatMoney(20, "USD")).toBe("$20.00");
    expect(formatMoney(1500, "JPY")).toBe("¥1,500");
    expect(formatMoney(1234567.891, "USD")).toBe("$1,234,567.89");
  });
  test("합계 블록 숫자 (기호 없이, 통화 자릿수)", () => {
    expect(formatFigure(81680, "KRW")).toBe("81,680");
    expect(formatFigure(56.33, "USD")).toBe("56.33");
    expect(formatFigure(675.96, "USD")).toBe("675.96");
    expect(formatFigure(8450, "JPY")).toBe("8,450");
  });
  test("저장된 통화 설정 읽기 (v1 문자열, JSON, 잘못된 값)", () => {
    expect(parseDisplayCurrency("USD")).toBe("USD");
    expect(parseDisplayCurrency("jpy")).toBe("JPY");
    expect(parseDisplayCurrency('{"currencyMode":"JPY","billingCycle":"monthly"}')).toBe("JPY");
    expect(parseDisplayCurrency("EUR")).toBe("KRW");
    expect(parseDisplayCurrency("not json")).toBe("KRW");
    expect(parseDisplayCurrency(null)).toBe("KRW");
  });
});

describe("환율 안내", () => {
  test("시장 관례 기준 단위: $1, ¥100, €1", () => {
    expect(formatFxPair("USD", "KRW", RATES)).toBe("$1 = ₩1,450");
    expect(formatFxPair("KRW", "USD", RATES)).toBe("$1 = ₩1,450");
    expect(formatFxPair("JPY", "KRW", RATES)).toBe("¥100 = ₩967");
    expect(formatFxPair("USD", "JPY", RATES)).toBe("$1 = ¥150");
    expect(formatFxPair("EUR", "USD", RATES_EUR)).toBe("€1 = $1.09");
    expect(formatFxPair("EUR", "KRW", RATES_EUR)).toBe("€1 = ₩1,576");
    expect(formatFxPair("EUR", "KRW", RATES)).toBeNull();
    expect(formatFxPair("KRW", "KRW", RATES)).toBeNull();
  });
  test("표시 통화별로 합계에 쓴 환율만", () => {
    expect(fxPairs(["USD", "JPY"], "KRW", RATES)).toEqual(["$1 = ₩1,450", "¥100 = ₩967"]);
    expect(fxPairs(["KRW", "JPY", "USD"], "USD", RATES)).toEqual(["$1 = ¥150", "$1 = ₩1,450"]);
    expect(fxPairs(["KRW", "USD"], "JPY", RATES)).toEqual(["$1 = ¥150", "¥100 = ₩967"]);
    expect(fxPairs(["KRW"], "KRW", RATES)).toEqual([]);
    expect(fxPairs(["EUR", "USD"], "KRW", RATES)).toEqual(["$1 = ₩1,450"]);
  });
});

describe("홈 합계 (표시 통화별)", () => {
  test("원화: 기존과 같음 ₩81,680 · 연 ₩980,160", () => {
    const m = buildHomeModel(FIGMA, { today: TODAY, rates: RATES, display: "KRW" });
    expect(m.display).toBe("KRW");
    expect([m.monthly, m.yearly]).toEqual([81680, 980160]);
    expect(m.foreignCurrencies).toEqual(["USD"]);
  });
  test("달러: $56.33 · 연 $675.96, 원화 구독은 '≈ $' 줄, 달러 구독은 환산 줄 없음", () => {
    const m = buildHomeModel(FIGMA, { today: TODAY, rates: RATES, display: "USD" });
    // 52,680원 ÷ 1,450 = 36.331… + 20 = 56.331…
    expect(m.monthly).toBe(56.33);
    expect(m.yearly).toBe(675.96);
    expect(m.foreignCurrencies).toEqual(["KRW"]);
    const chatgpt = m.rows.find((r) => r.subscription.serviceName === "ChatGPT Plus")!;
    expect(chatgpt.converted).toBeNull();
    const youtube = m.rows.find((r) => r.subscription.serviceName === "YouTube Premium")!;
    expect(youtube.converted).toBeCloseTo(10.2759, 4);
    // 금액 순서는 통화와 무관
    const krwOrder = buildHomeModel(FIGMA, { today: TODAY, rates: RATES }).rows.map(
      (r) => r.subscription.id,
    );
    expect(m.rows.map((r) => r.subscription.id)).toEqual(krwOrder);
  });
  test("엔: ¥8,450 · 연 ¥101,400", () => {
    const m = buildHomeModel(FIGMA, { today: TODAY, rates: RATES, display: "JPY" });
    // 52,680 ÷ 1,450 × 150 = 5,449.66 + 3,000 = 8,449.66
    expect(m.monthly).toBe(8450);
    expect(m.yearly).toBe(101400);
    expect(m.foreignCurrencies.sort()).toEqual(["KRW", "USD"]);
  });
  test("오늘 결제 합계도 표시 통화로 (센트 반올림)", () => {
    const m = buildHomeModel([sub("A", 7890, 23), sub("B", 4.99, 23, { currency: "USD" })], {
      today: TODAY,
      rates: RATES,
      display: "USD",
    });
    // 7,890 ÷ 1,450 = 5.441… + 4.99 = 10.431…
    expect(m.todayTotal).toBe(10.43);
  });
  test("노선 결제 금액도 표시 통화 (묶음 합계용)", () => {
    const m = buildHomeModel(FIGMA, { today: TODAY, rates: RATES, display: "USD" });
    const chatgpt = m.payments.find((p) => p.subscriptionId === "ChatGPT Plus")!;
    expect(chatgpt.amount).toBe(20);
    expect(chatgpt.price).toBe(20);
  });
});

describe("유로 구독", () => {
  test("환율이 없으면 합계에서 빼고 따로 알림 (예전에는 €10을 $10로 더했음)", () => {
    const m = buildHomeModel([...FIGMA, EURO], { today: TODAY, rates: RATES });
    expect(m.count).toBe(7);
    expect(m.monthly).toBe(81680);
    expect(m.excludedCurrencies).toEqual(["EUR"]);
    expect(m.foreignCurrencies).toEqual(["USD"]);
    const row = m.rows[m.rows.length - 1];
    expect(row.subscription.serviceName).toBe("Le Monde");
    expect(row.monthly).toBeNull();
    expect(row.converted).toBeNull();
    expect(m.payments.find((p) => p.subscriptionId === "Le Monde")!.amount).toBeNull();
  });
  test("환율이 있으면 환산해 합계에 넣음", () => {
    const m = buildHomeModel([...FIGMA, EURO], { today: TODAY, rates: RATES_EUR });
    // €10 ÷ 0.92 × 1,450 = 15,760.87
    expect(m.monthly).toBe(81680 + 15761);
    expect(m.excludedCurrencies).toEqual([]);
    expect(m.foreignCurrencies.sort()).toEqual(["EUR", "USD"]);
    const usd = buildHomeModel([EURO], { today: TODAY, rates: RATES_EUR, display: "USD" });
    expect(usd.monthly).toBe(10.87);
  });
  test("분석: 환율이 없는 구독은 순위에서 빠지고 비율은 나머지로 100%", () => {
    const m = buildAnalyticsModel([...FIGMA, EURO], { rates: RATES });
    expect(m.count).toBe(7);
    expect(m.excludedCurrencies).toEqual(["EUR"]);
    expect(m.bySubscription.items.map((i) => i.key)).not.toContain("Le Monde");
    expect(m.bySubscription.items.reduce((s, i) => s + i.share, 0)).toBe(100);
  });
  test("결제 예정: 환율이 없는 결제는 금액 합계에서 빠지고 건수에는 셈", () => {
    const payments = getMonthPayments([sub("A", 7890, 25), EURO], NOV, {
      today: TODAY,
      rates: RATES,
    });
    expect(payments.find((p) => p.subscriptionId === "Le Monde")!.amount).toBeNull();
    expect(summarizeMonth(payments, NOV, TODAY)).toEqual({
      period: "current",
      total: 7890,
      count: 2,
    });
  });
});

describe("분석·결제 예정 (표시 통화별)", () => {
  test("분석 합계는 홈과 같고, 비율은 통화와 무관", () => {
    const krw = buildAnalyticsModel(FIGMA, { rates: RATES });
    for (const display of ["USD", "JPY"] as const) {
      const m = buildAnalyticsModel(FIGMA, { rates: RATES, display });
      const home = buildHomeModel(FIGMA, { today: TODAY, rates: RATES, display });
      expect(m.display).toBe(display);
      expect([m.monthly, m.yearly]).toEqual([home.monthly, home.yearly]);
      expect(m.bySubscription.items.map((i) => [i.key, i.share, i.cumulative])).toEqual(
        krw.bySubscription.items.map((i) => [i.key, i.share, i.cumulative]),
      );
      expect(m.byCategory.items.map((i) => [i.key, i.share])).toEqual(
        krw.byCategory.items.map((i) => [i.key, i.share]),
      );
    }
    const usd = buildAnalyticsModel(FIGMA, { rates: RATES, display: "USD" });
    expect(usd.bySubscription.items[0].monthly).toBe(20);
    // 원래 통화 월 금액은 그대로
    expect(usd.bySubscription.items[1].monthlyPrice).toBe(14900);
  });
  test("결제 예정 요약: 11월 전체 $56.33 / ¥8,450", () => {
    const usd = getMonthPayments(FIGMA, NOV, { today: TODAY, rates: RATES, display: "USD" });
    expect(summarizeMonth(usd, NOV, new Date(2026, 9, 1), "USD")).toEqual({
      period: "future",
      total: 56.33,
      count: 6,
    });
    const jpy = getMonthPayments(FIGMA, NOV, { today: TODAY, rates: RATES, display: "JPY" });
    expect(summarizeMonth(jpy, NOV, new Date(2026, 9, 1), "JPY").total).toBe(8450);
    const chatgpt = jpy.find((p) => p.subscriptionId === "ChatGPT Plus")!;
    expect([chatgpt.price, chatgpt.currency, chatgpt.amount]).toEqual([20, "USD", 3000]);
  });
});
