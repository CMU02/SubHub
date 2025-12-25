/**
 * Currency Formatter 유틸리티 테스트
 */

import { formatCurrency, convertCurrency } from "../currencyFormatter";
import { ExchangeRates } from "../../types/Currency";

describe("formatCurrency", () => {
  it("USD 형식으로 포맷팅 (소수점 2자리)", () => {
    expect(formatCurrency(123.45, "USD")).toBe("$123.45");
    expect(formatCurrency(1234.56, "USD")).toBe("$1,234.56");
    expect(formatCurrency(0, "USD")).toBe("$0.00");
  });

  it("KRW 형식으로 포맷팅 (천 단위 구분자)", () => {
    expect(formatCurrency(172300, "KRW")).toBe("₩172,300");
    expect(formatCurrency(1000000, "KRW")).toBe("₩1,000,000");
    expect(formatCurrency(0, "KRW")).toBe("₩0");
  });

  it("JPY 형식으로 포맷팅 (천 단위 구분자)", () => {
    expect(formatCurrency(18517, "JPY")).toBe("¥18,517");
    expect(formatCurrency(1000000, "JPY")).toBe("¥1,000,000");
    expect(formatCurrency(0, "JPY")).toBe("¥0");
  });

  it("큰 숫자를 올바르게 포맷팅", () => {
    expect(formatCurrency(1234567.89, "USD")).toBe("$1,234,567.89");
    expect(formatCurrency(9999999, "KRW")).toBe("₩9,999,999");
  });

  it("소수점이 있는 KRW/JPY는 정수로 반올림", () => {
    expect(formatCurrency(172300.7, "KRW")).toBe("₩172,301");
    expect(formatCurrency(18517.4, "JPY")).toBe("¥18,517");
  });
});

describe("convertCurrency", () => {
  const mockRates: ExchangeRates = {
    USD_KRW: 1400,
    USD_JPY: 150,
    lastUpdated: Date.now(),
  };

  it("USD는 변환하지 않음", () => {
    expect(convertCurrency(100, "USD", mockRates)).toBe(100);
  });

  it("USD를 KRW로 변환", () => {
    expect(convertCurrency(100, "KRW", mockRates)).toBe(140000);
    expect(convertCurrency(1, "KRW", mockRates)).toBe(1400);
  });

  it("USD를 JPY로 변환", () => {
    expect(convertCurrency(100, "JPY", mockRates)).toBe(15000);
    expect(convertCurrency(1, "JPY", mockRates)).toBe(150);
  });

  it("0 금액 변환", () => {
    expect(convertCurrency(0, "KRW", mockRates)).toBe(0);
    expect(convertCurrency(0, "JPY", mockRates)).toBe(0);
  });
});
