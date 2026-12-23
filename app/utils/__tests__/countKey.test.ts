// 개수에 따라 문구 키 고르기 (영어 단수형). 실제 번역 파일로 확인
import { describe, expect, test } from "bun:test";
import en from "../../locales/en.json";
import ja from "../../locales/ja.json";
import ko from "../../locales/ko.json";
import { countKey } from "../countKey";

const lookup = (dict: object, key: string): unknown =>
  key
    .split(".")
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], dict);

/** 1개일 수 있어 단수형이 필요한 문구 */
const KEYS = [
  "home.title",
  "home.totalA11y",
  "home.totalA11yEquivalent",
  "home.blocks.a11yInDays",
  "addMethod.menuNote",
  "analytics.count",
  "analytics.categoryRowA11y",
  "upcomingPayments.count",
];

describe("countKey", () => {
  test("1이면 단수형 키, 그 밖에는 원래 키", () => {
    expect(countKey("home.title", 1)).toBe("home.titleOne");
    expect(countKey("home.title", 0)).toBe("home.title");
    expect(countKey("home.title", 2)).toBe("home.title");
  });

  test.each(KEYS)("%s: 세 언어 모두 단수형이 있음", (key) => {
    for (const dict of [ko, en, ja]) {
      expect(typeof lookup(dict, key)).toBe("string");
      expect(typeof lookup(dict, countKey(key, 1))).toBe("string");
    }
  });

  test("영어 단수형에는 복수 명사가 남지 않음", () => {
    for (const key of KEYS) {
      const text = String(lookup(en, countKey(key, 1)));
      expect(text).not.toMatch(
        /\{\{(count|days)\}\} (AI )?(subscriptions|days|scans|items|payments)\b/,
      );
    }
  });
});
