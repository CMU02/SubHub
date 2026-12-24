// 결제 알림 문구 (domain/paymentReminder.ts): 세 언어, 통화별 금액, 결제까지 남은 날
import { describe, expect, test } from "bun:test";
import { supportedLocales } from "../../locales";
import { needsReminderRefresh, paymentReminderText } from "../paymentReminder";

const netflix = { serviceName: "Netflix", price: 13500, currency: "KRW" };

describe("paymentReminderText", () => {
  test("하루 전이면 세 언어 모두 '내일'로 씀", () => {
    expect(paymentReminderText(netflix, 1, "ko")).toEqual({
      title: "내일은 Netflix 결제일이에요",
      body: "내일 Netflix ₩13,500 결제 예정이에요",
    });
    expect(paymentReminderText(netflix, 1, "en")).toEqual({
      title: "Netflix is due tomorrow",
      body: "Netflix ₩13,500 is due tomorrow",
    });
    expect(paymentReminderText(netflix, 1, "ja")).toEqual({
      title: "明日はNetflixの支払い日です",
      body: "明日、Netflix ₩13,500の支払いがあります",
    });
  });

  test("결제 당일이면 '오늘'로 씀", () => {
    expect(paymentReminderText(netflix, 0, "ko")).toEqual({
      title: "오늘은 Netflix 결제일이에요",
      body: "오늘 Netflix ₩13,500 결제 예정이에요",
    });
    expect(paymentReminderText(netflix, 0, "en")).toEqual({
      title: "Netflix is due today",
      body: "Netflix ₩13,500 is due today",
    });
    expect(paymentReminderText(netflix, 0, "ja")).toEqual({
      title: "今日はNetflixの支払い日です",
      body: "今日、Netflix ₩13,500の支払いがあります",
    });
  });

  test("이틀 이상 남았으면 남은 날수를 씀", () => {
    expect(paymentReminderText(netflix, 3, "ko")).toEqual({
      title: "Netflix 결제일이 3일 남았어요",
      body: "3일 뒤 Netflix ₩13,500 결제 예정이에요",
    });
    expect(paymentReminderText(netflix, 3, "en")).toEqual({
      title: "Netflix is due in 3 days",
      body: "Netflix ₩13,500 is due in 3 days",
    });
    expect(paymentReminderText(netflix, 3, "ja")).toEqual({
      title: "Netflixの支払い日まであと3日です",
      body: "3日後にNetflix ₩13,500の支払いがあります",
    });
  });

  test("금액은 통화 기호와 자릿수에 맞춤", () => {
    const body = (price: number, currency: string) =>
      paymentReminderText({ serviceName: "Claude", price, currency }, 1, "en").body;
    expect(body(20, "USD")).toBe("Claude $20.00 is due tomorrow");
    expect(body(1200, "JPY")).toBe("Claude ¥1,200 is due tomorrow");
    expect(body(9.9, "EUR")).toBe("Claude €9.90 is due tomorrow");
    expect(body(1000, "XYZ")).toBe("Claude 1,000.00 XYZ is due tomorrow");
  });

  test("서비스 이름에 치환 기호가 있어도 그대로 씀", () => {
    const text = paymentReminderText(
      { serviceName: "A$&B {{amount}}", price: 20, currency: "USD" },
      1,
      "en",
    );
    expect(text.title).toBe("A$&B {{amount}} is due tomorrow");
    expect(text.body).toBe("A$&B {{amount}} $20.00 is due tomorrow");
  });

  test("세 언어 모두 채우지 못한 자리나 이모지가 없음", () => {
    for (const locale of supportedLocales) {
      for (const days of [0, 1, 2, 7]) {
        const { title, body } = paymentReminderText(netflix, days, locale);
        expect(`${title} ${body}`).not.toMatch(/[{}]|\p{Extended_Pictographic}/u);
      }
    }
  });
});

describe("needsReminderRefresh", () => {
  test("예약된 알림이 모두 지금 언어면 다시 예약하지 않음", () => {
    expect(needsReminderRefresh([], "ko")).toBe(false);
    expect(needsReminderRefresh([{ locale: "ko" }, { locale: "ko" }], "ko")).toBe(false);
  });

  test("다른 언어로 예약된 알림이 있으면 다시 예약", () => {
    expect(needsReminderRefresh([{ locale: "en" }, { locale: "ko" }], "en")).toBe(true);
  });

  test("언어 기록이 없는 예전 버전의 알림은 다시 예약", () => {
    expect(needsReminderRefresh([{}], "ko")).toBe(true);
  });
});
