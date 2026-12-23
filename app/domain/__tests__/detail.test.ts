import { describe, expect, test } from "bun:test";
import type { Subscription } from "../../types/Subscription";
import { buildDetailModel } from "../detail";
import { buildHomeModel } from "../home";
import {
  hasUnseenPriceChange,
  isPriceChanged,
  priceChangeOnSave,
  unseenPriceChangeIds,
} from "../priceChange";
import {
  buildUpdateInput,
  formatPriceInput,
  formFromSubscription,
  hasErrors,
  parsePriceInput,
  sanitizeDayInput,
  sanitizePriceInput,
  validateForm,
} from "../subscriptionForm";

const RATES = { USD_KRW: 1450, USD_JPY: 150, lastUpdated: 0 };
const TODAY = new Date(2026, 10, 23); // Figma 기준일 2026-11-23
const NOW = new Date("2026-11-23T03:00:00.000Z");

const sub = (extra: Partial<Subscription> = {}): Subscription => ({
  id: "netflix",
  userId: "local-user",
  serviceName: "Netflix",
  category: "streaming",
  price: 13500,
  currency: "KRW",
  billingCycle: "monthly",
  paymentDate: 5,
  paymentMethod: "credit_card",
  color: "#FF3B30",
  icon: "tv",
  createdAt: "2026-01-10T00:00:00.000Z",
  updatedAt: "2026-01-10T00:00:00.000Z",
  ...extra,
});

describe("요금 변경 기록", () => {
  test("금액이나 통화가 바뀌면 변경", () => {
    expect(
      isPriceChanged({ price: 13500, currency: "KRW" }, { price: 17000, currency: "KRW" }),
    ).toBe(true);
    expect(isPriceChanged({ price: 20, currency: "USD" }, { price: 20, currency: "EUR" })).toBe(
      true,
    );
  });

  test("같은 금액·통화(대소문자·빈 통화 포함)는 변경 아님", () => {
    expect(
      isPriceChanged({ price: 13500, currency: "KRW" }, { price: 13500.0, currency: "krw" }),
    ).toBe(false);
    expect(isPriceChanged({ price: 4400, currency: "" }, { price: 4400, currency: "KRW" })).toBe(
      false,
    );
  });

  test("바뀌면 이전 요금과 '확인 안 함'을 남김", () => {
    expect(
      priceChangeOnSave({ price: 4400, currency: "KRW" }, { price: 4900, currency: "KRW" }, NOW),
    ).toEqual({
      previousPrice: 4400,
      previousCurrency: "KRW",
      priceChangedAt: NOW.toISOString(),
      priceChangeSeen: false,
    });
    expect(
      priceChangeOnSave({ price: 4400, currency: "KRW" }, { price: 4400, currency: "KRW" }, NOW),
    ).toBeNull();
  });

  test("기록이 없는 예전 데이터와 확인한 변경은 표시하지 않음", () => {
    expect(hasUnseenPriceChange(sub())).toBe(false);
    expect(hasUnseenPriceChange(sub({ previousPrice: 4400, priceChangeSeen: true }))).toBe(false);
    expect(hasUnseenPriceChange(sub({ previousPrice: 4400, priceChangeSeen: false }))).toBe(true);
    // 표시 여부만 false로 남은 깨진 기록은 무시
    expect(hasUnseenPriceChange(sub({ priceChangeSeen: false }))).toBe(false);
  });

  test("홈: 확인하지 않은 변경이 있는 구독만 행과 정류장에 changed", () => {
    const subs = [
      sub({ id: "a", previousPrice: 12000, priceChangeSeen: false }),
      sub({ id: "b", paymentDate: 8 }),
      sub({ id: "c", paymentDate: 10, previousPrice: 9000, priceChangeSeen: true }),
    ];
    expect([...unseenPriceChangeIds(subs)]).toEqual(["a"]);
    const model = buildHomeModel(subs, { today: TODAY, rates: RATES });
    expect(model.rows.filter((r) => r.changed).map((r) => r.subscription.id)).toEqual(["a"]);
    expect(model.payments.filter((p) => p.changed).map((p) => p.subscriptionId)).toEqual(["a"]);
  });

  test("홈: 개발 샘플이 넘긴 changedIds가 저장된 기록보다 우선", () => {
    const subs = [sub({ id: "a", previousPrice: 12000, priceChangeSeen: false }), sub({ id: "b" })];
    const model = buildHomeModel(subs, { today: TODAY, rates: RATES, changedIds: new Set(["b"]) });
    expect(model.rows.filter((r) => r.changed).map((r) => r.subscription.id)).toEqual(["b"]);
  });
});

describe("수정 폼", () => {
  test("저장된 구독 → 입력값 (달러는 끝의 0을 지움)", () => {
    const form = formFromSubscription(sub({ price: 20, currency: "usd" }));
    expect(form.price).toBe("20");
    expect(form.currency).toBe("USD");
    expect(formFromSubscription(sub({ price: 9.9, currency: "USD" })).price).toBe("9.9");
    expect(formFromSubscription(sub()).price).toBe("13500");
    // 끝의 0은 소수점 뒤에서만 지움
    expect(formFromSubscription(sub({ price: 100, currency: "USD" })).price).toBe("100");
    expect(formFromSubscription(sub({ price: 10.05, currency: "USD" })).price).toBe("10.05");
    expect(formFromSubscription(sub({ price: 0, currency: "USD" })).price).toBe("0");
  });

  test("예전 주간 데이터는 등록한 날의 요일로 채움", () => {
    // 2026-01-10은 토요일
    const form = formFromSubscription(
      sub({ billingCycle: "weekly", createdAt: "2026-01-10T12:00:00", paymentDate: undefined }),
    );
    expect(form.billingCycle).toBe("weekly");
    expect(form.paymentWeekday).toBe(6);
    expect(
      formFromSubscription(sub({ billingCycle: "weekly", paymentWeekday: 1 })).paymentWeekday,
    ).toBe(1);
  });

  test("요금 입력 정리: 원화는 정수, 달러는 소수 둘째 자리까지", () => {
    expect(sanitizePriceInput("13,500원", "KRW")).toBe("13500");
    expect(sanitizePriceInput("12.5", "KRW")).toBe("12"); // 원화는 소수점 뒤를 버림
    expect(sanitizePriceInput("0013", "KRW")).toBe("13");
    expect(sanitizePriceInput("20.999", "USD")).toBe("20.99");
    expect(sanitizePriceInput("1.2.3", "USD")).toBe("1.23");
    expect(sanitizePriceInput(".5", "USD")).toBe("0.5");
    expect(sanitizePriceInput("20.", "USD")).toBe("20.");
  });

  test("요금 입력 표시: 천 단위 쉼표, 입력 중인 소수점 유지", () => {
    expect(formatPriceInput("13500")).toBe("13,500");
    expect(formatPriceInput("1234.5")).toBe("1,234.5");
    expect(formatPriceInput("20.")).toBe("20.");
    expect(formatPriceInput("")).toBe("");
    expect(parsePriceInput("20.")).toBe(20);
    expect(parsePriceInput("")).toBeNull();
    expect(sanitizeDayInput("3일1")).toBe("31");
  });

  test("요금 입력 표시: 아주 긴 숫자를 붙여 넣어도 느려지지 않음", () => {
    // 요금 칸에는 글자 수 제한이 없음. 길이의 제곱으로 느려지면 테스트 제한 시간을 넘김
    const shown = formatPriceInput("1".repeat(300_000));
    expect(shown).toHaveLength(399_999);
    expect(shown.startsWith("111,111,")).toBe(true);
    expect(shown.endsWith(",111")).toBe(true);
  });

  test("검사: 이름·0원·결제일 범위", () => {
    const ok = formFromSubscription(sub());
    expect(hasErrors(validateForm(ok))).toBe(false);
    expect(validateForm({ ...ok, serviceName: "  " }).serviceName).toBe("serviceNameRequired");
    expect(validateForm({ ...ok, serviceName: "가".repeat(51) }).serviceName).toBe(
      "serviceNameTooLong",
    );
    expect(validateForm({ ...ok, price: "0" }).price).toBe("pricePositive");
    expect(validateForm({ ...ok, price: "" }).price).toBe("priceInvalid");
    expect(validateForm({ ...ok, paymentDate: "32" }).paymentDate).toBe("paymentDateRange");
    expect(validateForm({ ...ok, paymentDate: "" }).paymentDate).toBe("paymentDateRange");
    // 주간은 결제일 대신 요일을 쓰므로 결제일을 검사하지 않음
    expect(
      validateForm({ ...ok, billingCycle: "weekly", paymentDate: "" }).paymentDate,
    ).toBeUndefined();
  });

  test("요금을 그대로 두고 저장하면 변경 기록을 붙이지 않음", () => {
    const original = sub();
    const input = buildUpdateInput(
      { ...formFromSubscription(original), serviceName: " Netflix " },
      original,
      NOW,
    );
    expect(input.serviceName).toBe("Netflix");
    expect(input.priceChangeSeen).toBeUndefined();
    expect(input.previousPrice).toBeUndefined();
  });

  test("요금을 바꿔 저장하면 이전 요금과 '확인 안 함'", () => {
    const original = sub();
    const input = buildUpdateInput(
      { ...formFromSubscription(original), price: "17000" },
      original,
      NOW,
    );
    expect(input.price).toBe(17000);
    expect(input.previousPrice).toBe(13500);
    expect(input.priceChangeSeen).toBe(false);
  });

  test("주간으로 바꾸면 요일을 저장하고 예전 결제일은 남김", () => {
    const original = sub();
    const input = buildUpdateInput(
      { ...formFromSubscription(original), billingCycle: "weekly", paymentWeekday: 1 },
      original,
      NOW,
    );
    expect(input.billingCycle).toBe("weekly");
    expect(input.paymentWeekday).toBe(1);
    expect(input.paymentDate).toBe(5);
    const monthly = buildUpdateInput(
      { ...formFromSubscription(original), paymentDate: "21" },
      original,
      NOW,
    );
    expect(monthly.paymentDate).toBe(21);
    expect(monthly.paymentWeekday).toBeUndefined();
  });
});

describe("상세 블록과 1년 카드", () => {
  const OTHERS = [
    sub({ id: "chatgpt", price: 20, currency: "USD" }),
    sub({ id: "youtube", price: 14900 }),
    sub({ id: "spotify", price: 11990 }),
    sub({ id: "coupang", price: 7890 }),
    sub({ id: "icloud", price: 4400 }),
  ];
  const detail = (
    target: Subscription,
    others: Subscription[] = OTHERS,
    options: Partial<Parameters<typeof buildDetailModel>[2]> = {},
  ) => buildDetailModel(target, others, { today: TODAY, rates: RATES, display: "KRW", ...options });

  test("시안 그대로: D-12, 진행 60%, 1년 ₩162,000, 전체의 17%", () => {
    const model = detail(sub());
    expect(model.payment).toEqual({
      date: new Date(2026, 11, 5),
      daysUntil: 12,
      progress: 0.6,
      following: new Date(2027, 0, 5),
    });
    expect(model.converted).toBeNull();
    expect(model.equivalent).toEqual({ period: "year", amount: 162000, currency: "KRW" });
    expect(model.share).toBe(17);
  });

  test("비율은 분석 화면과 같고, 목록에 남은 예전 값 대신 지금 구독을 씀", () => {
    const stale = [...OTHERS, sub({ price: 999999 })];
    expect(detail(sub(), stale).share).toBe(17);
  });

  test("오늘 결제면 진행은 가득 차고 그다음 결제일을 알려 줌", () => {
    const weekly = sub({ billingCycle: "weekly", paymentWeekday: 1 });
    expect(detail(weekly).payment).toEqual({
      date: TODAY,
      daysUntil: 0,
      progress: 1,
      following: new Date(2026, 10, 30),
    });
  });

  test("주간은 7일, 연간은 1년을 기준으로 진행을 셈", () => {
    const weekly = detail(sub({ billingCycle: "weekly", paymentWeekday: 3 }));
    expect(weekly.payment?.daysUntil).toBe(2);
    expect(weekly.payment?.progress).toBeCloseTo(5 / 7);
    const yearly = detail(
      sub({ billingCycle: "yearly", paymentDate: 2, createdAt: "2026-03-02T09:00:00.000Z" }),
    );
    expect(yearly.payment?.daysUntil).toBe(99);
    expect(yearly.payment?.progress).toBeCloseTo((365 - 99) / 365);
  });

  test("31일 결제는 짧은 달의 마지막 날부터 셈", () => {
    const model = detail(sub({ paymentDate: 31 }), OTHERS, { today: new Date(2027, 2, 10) });
    expect(model.payment?.date).toEqual(new Date(2027, 2, 31));
    // 2월 28일 → 3월 31일은 31일, 10일 지남
    expect(model.payment?.progress).toBeCloseTo(10 / 31);
  });

  test("외화는 환산 금액을 함께 주고 1년 금액은 표시 통화로", () => {
    const model = detail(sub({ price: 20, currency: "USD" }));
    expect(model.converted).toBe(29000);
    expect(model.equivalent).toEqual({ period: "year", amount: 348000, currency: "KRW" });
  });

  test("연간 구독은 같은 금액을 되풀이하지 않고 한 달 금액을 보여 줌", () => {
    const model = detail(sub({ billingCycle: "yearly", price: 24000 }));
    expect(model.equivalent).toEqual({ period: "month", amount: 2000, currency: "KRW" });
  });

  test("환율이 없는 통화는 원래 통화로 보여 주고 비율은 없음", () => {
    const model = detail(sub({ price: 5, currency: "EUR" }));
    expect(model.converted).toBeNull();
    expect(model.equivalent).toEqual({ period: "year", amount: 60, currency: "EUR" });
    expect(model.share).toBeNull();
  });

  test("구독이 하나뿐이면 비율이 늘 100%라 보여 주지 않음", () => {
    expect(detail(sub(), []).share).toBeNull();
  });

  test("결제일이 없으면 결제 정보가 없음", () => {
    expect(detail(sub({ paymentDate: undefined })).payment).toBeNull();
  });
});
