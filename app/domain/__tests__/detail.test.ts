import { describe, expect, test } from "bun:test";
import type { Subscription } from "../../types/Subscription";
import { buildHomeModel } from "../home";
import { layoutScaleLabels, miniRoute, miniRouteX } from "../miniRoute";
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

describe("상세 작은 노선", () => {
  test("30일 안은 실제 날짜 비율, 밖은 끝까지", () => {
    expect(miniRoute(12)).toEqual({ days: 12, inWindow: true, fraction: 0.4 });
    expect(miniRoute(30).inWindow).toBe(true);
    expect(miniRoute(99)).toEqual({ days: 99, inWindow: false, fraction: 1 });
    expect(miniRoute(0).fraction).toBe(0);
  });

  test("x는 양 끝 inset 안쪽", () => {
    expect(miniRouteX(0, 329, 7)).toBe(7);
    expect(miniRouteX(1, 329, 7)).toBe(322);
    expect(miniRouteX(0.4, 329, 7)).toBeCloseTo(7 + 315 * 0.4);
  });

  test("D-12: 날짜는 정류장 아래 가운데, 오늘·30일 모두 보임", () => {
    const x = miniRouteX(0.4, 329, 7);
    const out = layoutScaleLabels({
      width: 329,
      stopX: x,
      todayWidth: 24,
      stopWidth: 50,
      endWidth: 26,
    });
    expect(out.stopLeft).toBeCloseTo(x - 25);
    expect(out.showToday).toBe(true);
    expect(out.showEnd).toBe(true);
  });

  test("D-28: 날짜는 카드 안으로 맞추고 30일은 숨김 (정류장은 그대로)", () => {
    const x = miniRouteX(28 / 30, 329, 7);
    const out = layoutScaleLabels({
      width: 329,
      stopX: x,
      todayWidth: 24,
      stopWidth: 56,
      endWidth: 26,
    });
    expect(out.stopLeft).toBe(329 - 56);
    expect(out.showEnd).toBe(false);
    expect(out.showToday).toBe(true);
  });

  test("D-1: 오늘 라벨과 겹치면 오늘을 숨김", () => {
    const x = miniRouteX(1 / 30, 329, 7);
    const out = layoutScaleLabels({
      width: 329,
      stopX: x,
      todayWidth: 24,
      stopWidth: 50,
      endWidth: 26,
    });
    expect(out.stopLeft).toBe(0);
    expect(out.showToday).toBe(false);
  });
});
