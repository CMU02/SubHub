import { expect, test } from "bun:test";
import type { PresetCatalog } from "@subhub/shared";
import { isMeaningful, parseModelJson, toOcrResult } from "./ocrResult";

// 테스트용 인기 서비스 목록: 넷플릭스(프리미엄 요금제)와 티빙(베이직 요금제)
const catalog: PresetCatalog = {
  version: "1",
  services: [
    {
      id: "netflix",
      names: { ko: "넷플릭스", en: "Netflix", ja: "Netflix" },
      aliases: ["넷플"],
      category: "streaming",
      color: "#FF3B30",
      icon: "play",
      plans: [
        {
          id: "netflix-premium",
          names: { ko: "프리미엄" },
          prices: { KRW: 17000, USD: 26.99, JPY: 2590 },
          isDefault: true,
        },
      ],
    },
    {
      id: "tving",
      names: { ko: "티빙" },
      aliases: [],
      category: "streaming",
      color: "#FF2D55",
      icon: "tv",
      plans: [
        {
          id: "tving-basic",
          names: { ko: "베이직" },
          prices: { KRW: 9500 },
          isDefault: true,
        },
      ],
    },
  ],
};

test("parseModelJson strips fences and prose", () => {
  expect(parseModelJson('```json\n{"price": 1}\n```')).toEqual({ price: 1 });
  expect(parseModelJson('Here it is: {"price": 1} done')).toEqual({ price: 1 });
  expect(parseModelJson('<think>{"x":0}</think>{"price": 2}')).toEqual({ price: 2 });
  expect(parseModelJson({ price: 3 })).toEqual({ price: 3 });
  expect(parseModelJson("no json")).toBeNull();
  expect(parseModelJson("[1,2]")).toBeNull();
  expect(parseModelJson(null)).toBeNull();
});

test("toOcrResult keeps valid values", () => {
  const r = toOcrResult(
    {
      serviceName: " Netflix ",
      price: 17000,
      currency: "krw",
      billingCycle: "monthly",
      paymentDate: "2027-01-05",
      category: "streaming",
      presetServiceId: "netflix",
      presetPlanId: "netflix-premium",
    },
    catalog,
  );
  expect(r).toEqual({
    serviceName: "Netflix",
    price: 17000,
    currency: "KRW",
    billingCycle: "monthly",
    paymentDate: "2027-01-05",
    category: "streaming",
    preset: {
      serviceId: "netflix",
      planId: "netflix-premium",
      names: { ko: "넷플릭스", en: "Netflix", ja: "Netflix" },
      category: "streaming",
      color: "#FF3B30",
      icon: "play",
      planPrices: { KRW: 17000, USD: 26.99, JPY: 2590 },
    },
  });
});

test("toOcrResult nulls out-of-range values", () => {
  const r = toOcrResult(
    {
      serviceName: "",
      price: -5,
      currency: "GBP",
      billingCycle: "daily",
      paymentDate: "2026-02-30",
      category: "games",
      presetServiceId: null,
      presetPlanId: null,
    },
    catalog,
  );
  expect(r).toEqual({
    serviceName: null,
    price: null,
    currency: null,
    billingCycle: null,
    paymentDate: null,
    category: null,
    preset: null,
  });
  expect(toOcrResult({ price: "17,000", paymentDate: "2026-13-01" }, catalog)).toMatchObject({
    price: 17000,
    paymentDate: null,
  });
  expect(toOcrResult({ serviceName: "x".repeat(300) }, catalog).serviceName?.length).toBe(100);
});

test("rejects unknown preset ids", () => {
  expect(
    toOcrResult({ presetServiceId: "nope", presetPlanId: "netflix-premium" }, catalog).preset,
  ).toBeNull();
  const mixed = toOcrResult(
    { presetServiceId: "tving", presetPlanId: "netflix-premium" },
    catalog,
  ).preset;
  expect(mixed).toMatchObject({ serviceId: "tving", planId: null, planPrices: null });
});

test("isMeaningful needs name, price or preset", () => {
  const empty = toOcrResult(
    { currency: "KRW", category: "music", paymentDate: "2026-12-01" },
    catalog,
  );
  expect(isMeaningful(empty)).toBe(false);
  expect(isMeaningful({ ...empty, price: 1 })).toBe(true);
});

// 아래는 계획의 테스트에 더한 경계 확인

test("toOcrResult checks price bounds and string forms", () => {
  expect(toOcrResult({ price: 0 }, catalog).price).toBeNull();
  expect(toOcrResult({ price: 10_000_000 }, catalog).price).toBeNull();
  expect(toOcrResult({ price: 9_999_999 }, catalog).price).toBe(9_999_999);
  expect(toOcrResult({ price: "26.99" }, catalog).price).toBe(26.99);
  expect(toOcrResult({ price: "$26.99" }, catalog).price).toBeNull();
  expect(toOcrResult({ price: "" }, catalog).price).toBeNull();
  expect(toOcrResult({ price: "1.2.3" }, catalog).price).toBeNull();
  expect(toOcrResult({ price: Number.POSITIVE_INFINITY }, catalog).price).toBeNull();
  expect(toOcrResult({ price: Number.NaN }, catalog).price).toBeNull();
});

test("toOcrResult drops prices below the app's floor of 0.01", () => {
  // 앱(app/domain/ocr.ts OCR_PRICE_MIN)과 같은 하한. 더 작은 금액만 읽은 결과를 성공으로 보내지 않음
  for (const price of [0.005, 0.001, 1e-7, "0.00"]) {
    expect(toOcrResult({ price }, catalog).price).toBeNull();
  }
  expect(isMeaningful(toOcrResult({ price: 0.005 }, catalog))).toBe(false);
  // 1 미만은 달러·유로일 때만 남음 (아래 "prices below 1" 테스트)
  expect(toOcrResult({ price: 0.01, currency: "USD" }, catalog).price).toBe(0.01);
  expect(toOcrResult({ price: "0.01", currency: "USD" }, catalog).price).toBe(0.01);
});

test("toOcrResult rejects ambiguous price separators", () => {
  // 쉼표 소수점·점 천 단위·잘못 묶인 쉼표는 금액을 잘못 읽을 수 있어 null
  for (const price of ["9,99", "17.000", "1.234,56", "1,,000", ",5", "1,00", "12,3456", "5."]) {
    expect(toOcrResult({ price }, catalog).price).toBeNull();
  }
  // 쉼표 없는 숫자, 세 자리씩 묶은 쉼표, 소수점 아래 두 자리까지는 그대로
  expect(toOcrResult({ price: "17000" }, catalog).price).toBe(17000);
  expect(toOcrResult({ price: "17,000" }, catalog).price).toBe(17000);
  expect(toOcrResult({ price: "1,234,567" }, catalog).price).toBe(1_234_567);
  expect(toOcrResult({ price: "1,234.56" }, catalog).price).toBe(1234.56);
  expect(toOcrResult({ price: "9.9" }, catalog).price).toBe(9.9);
});

test("toOcrResult accepts real dates only", () => {
  expect(toOcrResult({ paymentDate: "2026-12-15" }, catalog).paymentDate).toBe("2026-12-15");
  expect(toOcrResult({ paymentDate: "2028-02-29" }, catalog).paymentDate).toBe("2028-02-29");
  expect(toOcrResult({ paymentDate: "2027-02-29" }, catalog).paymentDate).toBeNull();
  expect(toOcrResult({ paymentDate: "2026-12-5" }, catalog).paymentDate).toBeNull();
  expect(toOcrResult({ paymentDate: "2026-12-15T00:00:00Z" }, catalog).paymentDate).toBeNull();
  expect(toOcrResult({ paymentDate: 20261215 }, catalog).paymentDate).toBeNull();
});

test("toOcrResult matches enums case-insensitively", () => {
  expect(
    toOcrResult({ currency: "usd", billingCycle: "Yearly", category: "CLOUD" }, catalog),
  ).toMatchObject({ currency: "USD", billingCycle: "yearly", category: "cloud" });
});

test("toOcrResult keeps service when plan is missing", () => {
  const preset = toOcrResult({ presetServiceId: "tving" }, catalog).preset;
  expect(preset).toEqual({
    serviceId: "tving",
    planId: null,
    names: { ko: "티빙" },
    category: "streaming",
    color: "#FF2D55",
    icon: "tv",
    planPrices: null,
  });
});

test("toOcrResult does not share catalog objects", () => {
  const preset = toOcrResult(
    { presetServiceId: "netflix", presetPlanId: "netflix-premium" },
    catalog,
  ).preset;
  expect(preset?.names).not.toBe(catalog.services[0]?.names);
  expect(preset?.planPrices).not.toBe(catalog.services[0]?.plans[0]?.prices);
});

test("isMeaningful accepts name only or preset only", () => {
  const empty = toOcrResult({}, catalog);
  expect(isMeaningful({ ...empty, serviceName: "Netflix" })).toBe(true);
  const presetOnly = toOcrResult({ presetServiceId: "tving" }, catalog);
  expect(presetOnly.serviceName).toBeNull();
  expect(presetOnly.price).toBeNull();
  expect(isMeaningful(presetOnly)).toBe(true);
});

test("prices below 1 are kept only for USD and EUR", () => {
  // 원·엔·통화 미상은 앱이 소수점을 버려 0원이 되므로 서버에서 null (대체 모델로 넘어가게)
  expect(toOcrResult({ price: 0.5, currency: "KRW" }, catalog).price).toBeNull();
  expect(toOcrResult({ price: 0.99, currency: "JPY" }, catalog).price).toBeNull();
  expect(toOcrResult({ price: 0.01 }, catalog).price).toBeNull();
  expect(toOcrResult({ price: 0.5, currency: "USD" }, catalog).price).toBe(0.5);
  expect(toOcrResult({ price: 0.01, currency: "EUR" }, catalog).price).toBe(0.01);
  expect(toOcrResult({ price: 1, currency: "KRW" }, catalog).price).toBe(1);
  expect(isMeaningful(toOcrResult({ price: 0.5, currency: "KRW" }, catalog))).toBe(false);
});
