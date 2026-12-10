import { expect, test } from "bun:test";
import type { OcrResult } from "@subhub/shared";
import { ocrHasValue, ocrToCaptured, parseOcrResult } from "../ocr";
import { newSubscriptionForm } from "../subscriptionForm";

const base: OcrResult = {
  serviceName: null,
  price: null,
  currency: null,
  billingCycle: null,
  paymentDate: null,
  category: null,
  preset: null,
};
const netflix = {
  serviceId: "netflix",
  planId: "netflix-premium",
  names: { ko: "넷플릭스", en: "Netflix" },
  category: "streaming",
  color: "#FF3B30",
  icon: "play",
  planPrices: { KRW: 17000, USD: 26.99 },
};
const opts = { locale: "en" as const, display: "KRW" as const };

test("preset fills name, category, color, icon in app language", () => {
  expect(
    ocrToCaptured(
      { ...base, serviceName: "NETFLIX", price: 17000, currency: "KRW", preset: netflix },
      opts,
    ),
  ).toMatchObject({
    serviceName: "Netflix",
    category: "streaming",
    color: "#FF3B30",
    icon: "play",
    price: 17000,
    currency: "KRW",
  });
});

test("plan price only when photo has no price and cycle is monthly or unknown", () => {
  expect(ocrToCaptured({ ...base, currency: "USD", preset: netflix }, opts)).toMatchObject({
    price: 26.99,
    currency: "USD",
  });
  expect(ocrToCaptured({ ...base, preset: netflix }, opts)).toMatchObject({
    price: 17000,
    currency: "KRW",
  });
  expect(
    ocrToCaptured({ ...base, billingCycle: "yearly", preset: netflix }, opts).price,
  ).toBeUndefined();
  expect(
    ocrToCaptured({ ...base, preset: { ...netflix, planId: null, planPrices: null } }, opts).price,
  ).toBeUndefined();
});

test("payment date: day for monthly/yearly, weekday for weekly", () => {
  expect(ocrToCaptured({ ...base, price: 1, paymentDate: "2027-01-05" }, opts)).toMatchObject({
    paymentDate: "5",
    paymentDateFromPhoto: true,
  });
  expect(
    ocrToCaptured({ ...base, price: 1, billingCycle: "weekly", paymentDate: "2026-12-15" }, opts),
  ).toMatchObject({ billingCycle: "weekly", paymentWeekday: 2, paymentDateFromPhoto: true });
  expect(ocrToCaptured({ ...base, price: 1 }, opts).paymentDateFromPhoto).toBeUndefined();
});

test("weekly with a preset: no plan price, preset name, photo weekday", () => {
  // 요금제 가격은 매월 기준이라 매주 결제에는 쓰지 않음. 이름·색·아이콘은 preset에서
  const captured = ocrToCaptured(
    { ...base, billingCycle: "weekly", paymentDate: "2026-12-15", preset: netflix },
    opts,
  );
  expect(captured).toMatchObject({
    serviceName: "Netflix",
    color: "#FF3B30",
    icon: "play",
    billingCycle: "weekly",
    paymentWeekday: 2,
    paymentDateFromPhoto: true,
  });
  expect(captured.price).toBeUndefined();
  expect(captured.currency).toBeUndefined();
  // 사진에 금액이 있으면 매주여도 사진 값
  expect(
    ocrToCaptured(
      { ...base, billingCycle: "weekly", price: 4.99, currency: "USD", preset: netflix },
      opts,
    ),
  ).toMatchObject({ price: 4.99, currency: "USD" });
});

test("parseOcrResult rejects wrong shapes", () => {
  expect(parseOcrResult(null)).toBeNull();
  expect(parseOcrResult({ error: "unreadable" })).toBeNull();
  expect(
    parseOcrResult({ ...base, price: "17000", currency: "GBP", paymentDate: "2026-02-30" }),
  ).toEqual({ ...base });
});

test("parseOcrResult keeps valid values and preset", () => {
  const full: OcrResult = {
    serviceName: "Netflix",
    price: 17000,
    currency: "KRW",
    billingCycle: "monthly",
    paymentDate: "2026-12-15",
    category: "streaming",
    preset: netflix,
  };
  expect(parseOcrResult(full)).toEqual(full);
});

test("parseOcrResult drops a malformed preset or plan prices only", () => {
  expect(
    parseOcrResult({ ...base, serviceName: "Netflix", preset: { serviceId: "netflix" } }),
  ).toEqual({ ...base, serviceName: "Netflix" });
  expect(parseOcrResult({ ...base, preset: { ...netflix, planPrices: { KRW: -1 } } })).toEqual({
    ...base,
    preset: { ...netflix, planId: null, planPrices: null },
  });
  expect(parseOcrResult({ ...base, preset: { ...netflix, planId: null } })).toEqual({
    ...base,
    preset: { ...netflix, planId: null, planPrices: null },
  });
});

test("preset with unknown category falls back to other; no preset uses photo values", () => {
  expect(
    ocrToCaptured({ ...base, preset: { ...netflix, category: "gaming" } }, opts).category,
  ).toBe("other");
  expect(
    ocrToCaptured(
      { ...base, serviceName: "Calm", category: "other", price: 4.99, currency: "USD" },
      opts,
    ),
  ).toEqual({ serviceName: "Calm", category: "other", price: 4.99, currency: "USD" });
});

test("photo currency without a plan price (EUR) uses display currency order", () => {
  expect(
    ocrToCaptured({ ...base, currency: "EUR", preset: netflix }, { locale: "ko", display: "USD" }),
  ).toMatchObject({ serviceName: "넷플릭스", price: 26.99, currency: "USD" });
});

test("weekday stays in local time near midnight (2026-12-13 is Sunday)", () => {
  expect(
    ocrToCaptured({ ...base, billingCycle: "weekly", paymentDate: "2026-12-13" }, opts)
      .paymentWeekday,
  ).toBe(0);
});

test("weekday does not shift a day in a time zone behind UTC", () => {
  // new Date("YYYY-MM-DD")는 UTC 자정이라 UTC보다 늦은 시간대에서만 하루 앞으로 밀림.
  // KST·UTC 기기에서도 그 실수를 잡도록 시간대를 고정해서 확인
  const original = process.env.TZ;
  try {
    for (const tz of ["America/Los_Angeles", "Pacific/Pago_Pago"]) {
      process.env.TZ = tz;
      expect(
        ocrToCaptured({ ...base, billingCycle: "weekly", paymentDate: "2026-12-13" }, opts)
          .paymentWeekday,
      ).toBe(0);
      expect(
        ocrToCaptured({ ...base, billingCycle: "weekly", paymentDate: "2026-12-15" }, opts)
          .paymentWeekday,
      ).toBe(2);
    }
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});

test("parseOcrResult drops prices that would turn into exponent notation", () => {
  // String(1e-7) = "1e-7"는 폼에서 숫자만 남아 "17"이 되므로 받지 않음. 서버와 같은 상한(1천만 미만)
  for (const price of [1e-7, 0.001, 1e21, 10_000_000]) {
    expect(parseOcrResult({ ...base, price, currency: "USD" })?.price).toBeNull();
  }
  expect(parseOcrResult({ ...base, price: 0.01, currency: "USD" })?.price).toBe(0.01);
  expect(parseOcrResult({ ...base, price: 9_999_999, currency: "KRW" })?.price).toBe(9_999_999);
});

test("no plan price when the preset has no planId even if planPrices are given", () => {
  expect(
    ocrToCaptured({ ...base, preset: { ...netflix, planId: null } }, opts).price,
  ).toBeUndefined();
});

test("photo date fills both day and weekday so switching the cycle keeps photo values", () => {
  // 2026-12-18은 금요일(5). 주기를 바꿔도 "AI로 채움" 칸에 사진 값이 남도록 둘 다 넘김
  expect(
    ocrToCaptured({ ...base, billingCycle: "monthly", paymentDate: "2026-12-18" }, opts),
  ).toMatchObject({ paymentDate: "18", paymentWeekday: 5, paymentDateFromPhoto: true });
  expect(
    ocrToCaptured({ ...base, billingCycle: "weekly", paymentDate: "2026-12-18" }, opts),
  ).toMatchObject({ paymentDate: "18", paymentWeekday: 5, paymentDateFromPhoto: true });
});

test("ocrHasValue is true exactly when the add form gets a name or a price", () => {
  const cases: OcrResult[] = [
    base,
    { ...base, billingCycle: "weekly", paymentDate: "2026-12-15", category: "music" },
    { ...base, price: 0.5, currency: "KRW" },
    { ...base, price: 0.5, currency: "JPY" },
    { ...base, price: 0.5 },
    { ...base, price: 0.5, currency: "USD" },
    { ...base, price: 0.01, currency: "EUR" },
    { ...base, price: 1, currency: "KRW" },
    { ...base, serviceName: "Netflix" },
    { ...base, preset: { ...netflix, planId: null, planPrices: null } },
  ];
  const today = new Date(2026, 11, 8);
  for (const result of cases) {
    const { aiFilled } = newSubscriptionForm(today, ocrToCaptured(result, opts));
    const filled = aiFilled.includes("serviceName") || aiFilled.includes("price");
    expect({ result, has: ocrHasValue(result) }).toEqual({ result, has: filled });
  }
  expect(ocrHasValue(base)).toBe(false);
  expect(ocrHasValue({ ...base, price: 0.5, currency: "KRW" })).toBe(false);
  expect(ocrHasValue({ ...base, price: 0.5, currency: "USD" })).toBe(true);
});
