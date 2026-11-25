// 표시 통화 문구: 금액 읽기(접근성), 환율 안내 (실제 번역 문자열로 확인)
import { describe, expect, test } from "bun:test";
import en from "../../locales/en.json";
import ja from "../../locales/ja.json";
import ko from "../../locales/ko.json";
import { fxNoteFor, spokenMoney, totalsFxNote } from "../subscriptionLabels";

const RATES = { USD_KRW: 1450, USD_JPY: 150, lastUpdated: 0 };

/** 앱의 t와 같은 규칙: 점 경로로 찾아 {{name}} 치환 */
const makeT =
  (dict: object) =>
  (key: string, params: Record<string, string> = {}) => {
    const value = key
      .split(".")
      .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], dict);
    if (typeof value !== "string") throw new Error(`missing ${key}`);
    return value.replace(/\{\{(\w+)\}\}/g, (_, name) => params[name] ?? "");
  };

describe("금액 읽기", () => {
  test("한국어: 81,680원 / 56.33달러 / 1,500엔", () => {
    const t = makeT(ko);
    expect(spokenMoney(81680, "KRW", t)).toBe("81,680원");
    expect(spokenMoney(56.33, "USD", t)).toBe("56.33달러");
    expect(spokenMoney(1500, "JPY", t)).toBe("1,500엔");
    expect(spokenMoney(9.9, "EUR", t)).toBe("9.90유로");
  });
  test("영어·일본어도 같은 자릿수 규칙", () => {
    expect(spokenMoney(56.33, "USD", makeT(en))).toBe("56.33 dollars");
    expect(spokenMoney(81680, "KRW", makeT(ja))).toBe("81,680ウォン");
  });
  test("합계 접근성 문장에 단위가 한 번만 붙음", () => {
    const t = makeT(ko);
    expect(
      t("home.totalA11y", { month: "11월", amount: spokenMoney(56.33, "USD", t), count: "6" }),
    ).toBe("11월 구독료 56.33달러, 구독 6개");
    expect(t("detail.a11y.converted", { amount: spokenMoney(29000, "KRW", t) })).toBe(
      "약 29,000원",
    );
  });
});

describe("환율 안내", () => {
  const t = makeT(ko);
  test("합계: 표시 통화 기준으로 쓴 환율", () => {
    expect(
      totalsFxNote(
        { foreignCurrencies: ["USD"], excludedCurrencies: [], display: "KRW" },
        RATES,
        t,
      ),
    ).toBe("환율 $1 = ₩1,450 기준");
    expect(
      totalsFxNote(
        { foreignCurrencies: ["KRW", "JPY"], excludedCurrencies: [], display: "USD" },
        RATES,
        t,
      ),
    ).toBe("환율 $1 = ¥150 · $1 = ₩1,450 기준");
    expect(
      totalsFxNote({ foreignCurrencies: [], excludedCurrencies: [], display: "KRW" }, RATES, t),
    ).toBeUndefined();
  });
  test("합계: 환율이 없어 뺀 통화를 알림", () => {
    expect(
      totalsFxNote(
        { foreignCurrencies: ["USD"], excludedCurrencies: ["EUR"], display: "KRW" },
        RATES,
        t,
      ),
    ).toBe("환율 $1 = ₩1,450 기준\n환율 정보가 없는 통화(EUR)는 합계에서 빠져요");
  });
  test("구독 한 개: 표시 통화와 같으면 없음, 환율이 없으면 환산하지 않는다고", () => {
    expect(fxNoteFor("USD", "USD", RATES, t)).toBeUndefined();
    expect(fxNoteFor("KRW", "USD", RATES, t)).toBe("환율 $1 = ₩1,450 기준");
    expect(fxNoteFor("JPY", "KRW", RATES, t)).toBe("환율 ¥100 = ₩967 기준");
    expect(fxNoteFor("EUR", "KRW", RATES, t)).toBe("환율 정보가 없어 환산하지 않아요");
    expect(fxNoteFor("EUR", "KRW", { ...RATES, USD_EUR: 0.92 }, t)).toBe("환율 €1 = ₩1,576 기준");
  });
  test("세 언어 모두 통화 설정 문구가 있음", () => {
    for (const dict of [ko, en, ja]) {
      const tt = makeT(dict);
      for (const code of ["KRW", "USD", "JPY"])
        expect(tt(`settings.currencyOptions.${code}`)).toBeTruthy();
      expect(tt("settings.currencyRow")).toBeTruthy();
      expect(tt("settings.currencyFooter")).toBeTruthy();
      expect(tt("home.fxExcluded", { currencies: "EUR" })).toContain("EUR");
      expect(tt("home.fxMissing")).toBeTruthy();
    }
  });
});
