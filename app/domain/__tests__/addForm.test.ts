import { describe, expect, test } from "bun:test";
import { getNextPaymentDate } from "../billing";
import {
  buildCreateInput,
  FALLBACK_ICON,
  finishPriceInput,
  isHexColor,
  newSubscriptionForm,
  normalizeHexInput,
  type SubscriptionForm,
  toNewSubscription,
  validateForm,
} from "../subscriptionForm";

const TODAY = new Date(2026, 10, 23); // 2026-11-23 (월요일)
const NOW = new Date("2026-11-23T03:00:00.000Z");

const form = (extra: Partial<SubscriptionForm> = {}): SubscriptionForm => ({
  ...newSubscriptionForm(TODAY).form,
  serviceName: "샐러드 정기배송",
  price: "39000",
  ...extra,
});

describe("새 구독 폼", () => {
  test("직접 입력: 빈 이름·요금, 원화·매월, 결제일과 요일은 오늘, AI 표시 없음", () => {
    const { form: f, aiFilled } = newSubscriptionForm(TODAY);
    expect(f).toMatchObject({
      serviceName: "",
      price: "",
      currency: "KRW",
      billingCycle: "monthly",
      paymentDate: "23",
      paymentWeekday: 1,
      category: "",
      paymentMethod: "",
    });
    expect(aiFilled).toEqual([]);
  });

  test("사진에서 읽은 값: 실제로 채운 칸만 AI 표시, 달러는 소수 둘째 자리까지", () => {
    const { form: f, aiFilled } = newSubscriptionForm(TODAY, {
      serviceName: " ChatGPT Plus ",
      price: 20,
      currency: "usd",
      category: "Productivity",
    });
    expect(f.serviceName).toBe("ChatGPT Plus");
    expect(f.price).toBe("20.00");
    expect(f.currency).toBe("USD");
    expect(f.category).toBe("productivity");
    expect(aiFilled).toEqual(["serviceName", "category", "price"]);
  });

  test("사진 화면 기본값(금액 0·KRW·빈 카테고리)은 읽은 값으로 치지 않음", () => {
    const { form: f, aiFilled } = newSubscriptionForm(TODAY, {
      serviceName: "넷플릭스",
      price: 0,
      currency: "USD",
      category: "",
    });
    expect(aiFilled).toEqual(["serviceName"]);
    expect(f.price).toBe("");
    expect(f.currency).toBe("KRW");
  });

  test("모르는 카테고리는 그대로, 모르는 통화는 원화", () => {
    const { form: f } = newSubscriptionForm(TODAY, {
      price: "12,000",
      currency: "GBP",
      category: "교육",
    });
    expect(f.category).toBe("교육");
    expect(f.currency).toBe("KRW");
    expect(f.price).toBe("12000");
  });

  test("인기 서비스 목록에서 채운 값: 색·아이콘·결제일도 채우되 출처 표시는 이름·분류·금액만", () => {
    const today = new Date(2026, 11, 4); // 2026-12-04
    const { form: f, aiFilled } = newSubscriptionForm(
      today,
      {
        serviceName: "넷플릭스",
        price: "13500",
        currency: "KRW",
        category: "streaming",
        color: "#ff3b30",
        icon: "tv",
        paymentDate: "15",
      },
      { isKnownIcon: (id) => id === "tv" },
    );
    expect(f).toMatchObject({ color: "#FF3B30", icon: "tv", paymentDate: "15" });
    // 색·아이콘·결제일은 표시 없음
    expect(aiFilled).toEqual(["serviceName", "category", "price"]);
    // 모르는 색은 기본 색, 숫자가 아닌 결제일은 오늘
    expect(newSubscriptionForm(today, { color: "#123456", paymentDate: "x" }).form).toMatchObject({
      color: "#007AFF",
      paymentDate: "4",
    });
  });

  test("넘어온 결제일은 1~31일 때만 쓰고, 범위 밖이면 오늘", () => {
    const day = (paymentDate: string) =>
      newSubscriptionForm(TODAY, { paymentDate }).form.paymentDate;
    expect(day("1")).toBe("1");
    expect(day("31")).toBe("31");
    expect(day("05")).toBe("5");
    // 오늘(23일)로 대체
    expect(day("0")).toBe("23");
    expect(day("32")).toBe("23");
    expect(day("123")).toBe("23"); // 12일로 잘리지 않음
    expect(day("")).toBe("23");
  });

  test("넘어온 아이콘은 아는 id일 때만 쓰고, 모르면 기본 아이콘", () => {
    const isKnownIcon = (id: string) => id === "tv";
    expect(newSubscriptionForm(TODAY, { icon: " tv " }, { isKnownIcon }).form.icon).toBe("tv");
    expect(newSubscriptionForm(TODAY, { icon: "unknown_icon" }, { isKnownIcon }).form.icon).toBe(
      FALLBACK_ICON,
    );
    expect(newSubscriptionForm(TODAY, { icon: "" }, { isKnownIcon }).form.icon).toBe(FALLBACK_ICON);
    // 판별 함수가 없으면 넘어온 아이콘을 믿지 않음
    expect(newSubscriptionForm(TODAY, { icon: "tv" }).form.icon).toBe(FALLBACK_ICON);
  });
});

test("newSubscriptionForm uses captured cycle, weekday and marks payment date from photo", () => {
  const today = new Date(2026, 11, 8); // 화요일
  const weekly = newSubscriptionForm(today, {
    serviceName: "Calm",
    price: 4.99,
    currency: "USD",
    billingCycle: "weekly",
    paymentWeekday: 2,
    paymentDateFromPhoto: true,
  });
  expect(weekly.form).toMatchObject({ billingCycle: "weekly", paymentWeekday: 2 });
  expect(weekly.aiFilled).toEqual(expect.arrayContaining(["billingCycle", "paymentDate"]));
  const preset = newSubscriptionForm(today, { serviceName: "넷플릭스", paymentDate: "5" });
  expect(preset.aiFilled).not.toContain("paymentDate"); // 목록에서 온 결제일은 표시 안 함 (기존 동작)
  expect(newSubscriptionForm(today, { billingCycle: "daily" }).form.billingCycle).toBe("monthly");
});

test("newSubscriptionForm marks payment date only when the photo value was used", () => {
  const today = new Date(2026, 11, 8);
  const monthly = newSubscriptionForm(today, { paymentDate: "5", paymentDateFromPhoto: true });
  expect(monthly.form.paymentDate).toBe("5");
  expect(monthly.aiFilled).toContain("paymentDate");
  // 범위 밖 결제일은 오늘로 바뀌므로 표시 안 함
  expect(
    newSubscriptionForm(today, { paymentDate: "45", paymentDateFromPhoto: true }).aiFilled,
  ).not.toContain("paymentDate");
  // 매주인데 요일이 없거나 범위 밖이면 오늘 요일, 표시 안 함
  const badWeekday = newSubscriptionForm(today, {
    billingCycle: "weekly",
    paymentWeekday: 7,
    paymentDateFromPhoto: true,
  });
  expect(badWeekday.form.paymentWeekday).toBe(2);
  expect(badWeekday.aiFilled).toEqual(["billingCycle"]);
  // 주기를 넘기지 않으면 매월, 표시 안 함
  expect(newSubscriptionForm(today, { serviceName: "넷플릭스" }).aiFilled).not.toContain(
    "billingCycle",
  );
});

test("newSubscriptionForm uses the captured weekday, not today's (Sunday 0 included)", () => {
  const today = new Date(2026, 11, 8); // 화요일(2)
  for (const paymentWeekday of [0, 5] as const) {
    const weekly = newSubscriptionForm(today, {
      billingCycle: "weekly",
      paymentWeekday,
      paymentDateFromPhoto: true,
    });
    expect(weekly.form.paymentWeekday).toBe(paymentWeekday);
    expect(weekly.aiFilled).toContain("paymentDate");
  }
});

test("photo day and weekday both reach the form so a cycle change shows photo values", () => {
  const today = new Date(2026, 11, 8); // 화요일(2), 8일
  const photo = { paymentDate: "18", paymentWeekday: 5, paymentDateFromPhoto: true } as const;
  // 매월로 읽었어도 요일 칸은 사진 요일 (매주로 바꾸면 그 값이 보임)
  const monthly = newSubscriptionForm(today, { ...photo, billingCycle: "monthly" });
  expect(monthly.form).toMatchObject({ paymentDate: "18", paymentWeekday: 5 });
  expect(monthly.aiFilled).toContain("paymentDate");
  // 매주로 읽었어도 날짜 칸은 사진 날짜 (매월로 바꾸면 그 값이 보임)
  const weekly = newSubscriptionForm(today, { ...photo, billingCycle: "weekly" });
  expect(weekly.form).toMatchObject({ paymentDate: "18", paymentWeekday: 5 });
  expect(weekly.aiFilled).toContain("paymentDate");
});

describe("요금 입력 마무리", () => {
  test("달러·유로는 소수 둘째 자리, 원·엔은 정수", () => {
    expect(finishPriceInput("20", "USD")).toBe("20.00");
    expect(finishPriceInput("9.9", "EUR")).toBe("9.90");
    expect(finishPriceInput("20.", "USD")).toBe("20.00");
    expect(finishPriceInput("13500", "KRW")).toBe("13500");
    expect(finishPriceInput("", "USD")).toBe("");
    expect(finishPriceInput(".", "USD")).toBe("");
  });
});

describe("새 구독 저장 값", () => {
  test("매주: 요일을 저장하고 결제일은 비움", () => {
    const input = buildCreateInput(form({ billingCycle: "weekly", paymentWeekday: 3 }));
    expect(input.paymentWeekday).toBe(3);
    expect(input.paymentDate).toBeUndefined();
    expect(input.billingCycle).toBe("weekly");
  });

  test("매월: 결제일을 저장하고 요일은 비움", () => {
    const input = buildCreateInput(form({ paymentDate: "5", paymentWeekday: 3 }));
    expect(input.paymentDate).toBe(5);
    expect(input.paymentWeekday).toBeUndefined();
  });

  test("이름은 앞뒤 공백을 지우고, 빈 카테고리·결제 수단은 저장하지 않음", () => {
    const input = buildCreateInput(form({ serviceName: "  Notion  ", price: "5000" }));
    expect(input).toMatchObject({ serviceName: "Notion", price: 5000, currency: "KRW" });
    expect(input.category).toBeUndefined();
    expect(input.paymentMethod).toBeUndefined();
  });

  test("레코드: 매주 결제 요일을 저장함 (예전에는 빠졌음)", () => {
    const record = toNewSubscription(
      buildCreateInput(form({ billingCycle: "weekly", paymentWeekday: 3 })),
      "id-1",
      NOW,
    );
    expect(record.paymentWeekday).toBe(3);
    expect(record.paymentDate).toBeUndefined();
    expect(record).toMatchObject({
      id: "id-1",
      userId: "local-user",
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    });
    // 저장한 요일로 다음 결제일을 계산 (등록한 월요일이 아니라 수요일)
    expect(getNextPaymentDate(record, TODAY)).toEqual(new Date(2026, 10, 25));
  });

  test("레코드: 입력한 값을 그대로 옮김", () => {
    const input = buildCreateInput(
      form({
        category: "shopping",
        paymentMethod: "credit_card",
        color: "#34C759",
        icon: "shopping",
      }),
    );
    expect(toNewSubscription(input, "id-2", NOW)).toMatchObject({
      serviceName: "샐러드 정기배송",
      category: "shopping",
      price: 39000,
      currency: "KRW",
      billingCycle: "monthly",
      paymentDate: 23,
      paymentMethod: "credit_card",
      color: "#34C759",
      icon: "shopping",
    });
  });

  test("새 폼은 이름·요금을 넣기 전까지 오류", () => {
    expect(validateForm(newSubscriptionForm(TODAY).form)).toEqual({
      serviceName: "serviceNameRequired",
      price: "priceInvalid",
    });
    expect(validateForm(form())).toEqual({});
  });
});

describe("색상 직접 입력", () => {
  test("대문자·# 하나·여섯 자리까지", () => {
    expect(normalizeHexInput("ff5733")).toBe("#FF5733");
    expect(normalizeHexInput("#ff57339")).toBe("#FF5733");
    expect(normalizeHexInput("#zz12")).toBe("#12");
    expect(normalizeHexInput("")).toBe("");
  });

  test("HEX 색상 판별", () => {
    expect(isHexColor("#00C7BE")).toBe(true);
    expect(isHexColor("#00c7be")).toBe(true);
    expect(isHexColor("#00C7B")).toBe(false);
    expect(isHexColor("00C7BE")).toBe(false);
  });
});
