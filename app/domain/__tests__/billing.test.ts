import { describe, expect, test } from "bun:test";
import {
  getDaysUntilPayment,
  getNextPaymentDate,
  getPaymentDatesInRange,
  normalizeBillingCycle,
  toMonthlyAmount,
} from "../billing";

// 디자인 기준일: 2026-11-23 (월)
const TODAY = new Date(2026, 10, 23, 15, 30);
const sub = (
  o: Partial<{
    billingCycle: string;
    paymentDate: number;
    paymentWeekday: number;
    createdAt: string;
  }>,
) => ({
  billingCycle: "monthly",
  createdAt: "2026-03-10T00:00:00.000Z",
  ...o,
});
const ymd = (d: Date | null) => d && `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

describe("매월", () => {
  test("이번 달 결제일이 남아 있으면 이번 달", () => {
    expect(ymd(getNextPaymentDate(sub({ paymentDate: 25 }), TODAY))).toBe("2026-11-25");
    expect(getDaysUntilPayment(sub({ paymentDate: 25 }), TODAY)).toBe(2);
  });
  test("오늘이 결제일이면 D-0", () => {
    expect(getDaysUntilPayment(sub({ paymentDate: 23 }), TODAY)).toBe(0);
  });
  test("지났으면 다음 달 (디자인 샘플: Netflix 5일 = D-12, ChatGPT 21일 = D-28)", () => {
    expect(getDaysUntilPayment(sub({ paymentDate: 5 }), TODAY)).toBe(12);
    expect(getDaysUntilPayment(sub({ paymentDate: 21 }), TODAY)).toBe(28);
  });
  test("31일 결제는 짧은 달의 마지막 날로", () => {
    expect(ymd(getNextPaymentDate(sub({ paymentDate: 31 }), TODAY))).toBe("2026-11-30");
    expect(ymd(getNextPaymentDate(sub({ paymentDate: 31 }), new Date(2027, 1, 1)))).toBe(
      "2027-2-28",
    );
  });
  test("결제일이 없거나 범위 밖이면 null", () => {
    expect(getNextPaymentDate(sub({}), TODAY)).toBeNull();
    expect(getNextPaymentDate(sub({ paymentDate: 0 }), TODAY)).toBeNull();
    expect(getNextPaymentDate(sub({ paymentDate: 32 }), TODAY)).toBeNull();
  });
});

describe("매년", () => {
  test("등록한 달의 결제일, 올해 지났으면 내년", () => {
    expect(ymd(getNextPaymentDate(sub({ billingCycle: "yearly", paymentDate: 10 }), TODAY))).toBe(
      "2027-3-10",
    );
    expect(
      ymd(
        getNextPaymentDate(
          sub({ billingCycle: "yearly", paymentDate: 30, createdAt: "2025-11-01T00:00:00Z" }),
          TODAY,
        ),
      ),
    ).toBe("2026-11-30");
  });
});

describe("매주", () => {
  test("요일 필드 사용 (수요일 = 3 → 11/25)", () => {
    expect(ymd(getNextPaymentDate(sub({ billingCycle: "weekly", paymentWeekday: 3 }), TODAY))).toBe(
      "2026-11-25",
    );
  });
  test("오늘 요일이면 D-0", () => {
    expect(getDaysUntilPayment(sub({ billingCycle: "weekly", paymentWeekday: 1 }), TODAY)).toBe(0);
  });
  test("요일 필드가 없는 예전 데이터는 등록한 날의 요일", () => {
    // 2026-03-10 은 화요일 → 11/24
    expect(
      ymd(
        getNextPaymentDate(
          sub({ billingCycle: "weekly", paymentDate: 15, createdAt: "2026-03-10T12:00:00" }),
          TODAY,
        ),
      ),
    ).toBe("2026-11-24");
  });
  test("30일 안의 결제일은 4~5번", () => {
    const end = new Date(2026, 11, 23);
    expect(
      getPaymentDatesInRange(sub({ billingCycle: "weekly", paymentWeekday: 3 }), TODAY, end).map(
        ymd,
      ),
    ).toEqual(["2026-11-25", "2026-12-2", "2026-12-9", "2026-12-16", "2026-12-23"]);
  });
});

test("기간 내 매월 결제일", () => {
  expect(
    getPaymentDatesInRange(
      sub({ paymentDate: 21 }),
      new Date(2026, 11, 1),
      new Date(2027, 0, 31),
    ).map(ymd),
  ).toEqual(["2026-12-21", "2027-1-21"]);
});

test("결제 주기 정규화와 월 환산", () => {
  expect(normalizeBillingCycle("Yearly")).toBe("yearly");
  expect(normalizeBillingCycle("daily")).toBe("monthly");
  expect(toMonthlyAmount(120, "yearly")).toBe(10);
  expect(toMonthlyAmount(12, "weekly")).toBeCloseTo(52);
  expect(toMonthlyAmount(9, "monthly")).toBe(9);
});
