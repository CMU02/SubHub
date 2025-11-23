import { translations, supportedLocales } from "../locales";

/**
 * 번역 리소스 검증 테스트
 *
 * 이 테스트는 모든 언어 파일(en.json, ko.json, ja.json)이
 * 동일한 키 구조를 가지는지 검증합니다.
 */

/**
 * 객체의 모든 중첩된 키 경로를 추출하는 헬퍼 함수
 * 예: { a: { b: "value" } } => ["a.b"]
 */
function getAllKeys(obj: any, prefix: string = ""): string[] {
  const keys: string[] = [];

  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;

      if (typeof obj[key] === "object" && obj[key] !== null) {
        // 중첩된 객체인 경우 재귀적으로 키 추출
        keys.push(...getAllKeys(obj[key], fullKey));
      } else {
        // 리프 노드인 경우 키 추가
        keys.push(fullKey);
      }
    }
  }

  return keys.sort();
}

/**
 * 두 배열이 동일한 요소를 가지는지 비교하는 헬퍼 함수
 */
function arraysEqual(arr1: string[], arr2: string[]): boolean {
  if (arr1.length !== arr2.length) return false;
  return arr1.every((value, index) => value === arr2[index]);
}

/**
 * 두 배열의 차이를 찾는 헬퍼 함수
 */
function findArrayDifferences(
  arr1: string[],
  arr2: string[],
  label1: string,
  label2: string
): { onlyInFirst: string[]; onlyInSecond: string[] } {
  const onlyInFirst = arr1.filter((key) => !arr2.includes(key));
  const onlyInSecond = arr2.filter((key) => !arr1.includes(key));

  return { onlyInFirst, onlyInSecond };
}

describe("Translation Resources", () => {
  describe("키 구조 일관성", () => {
    it("모든 언어 파일이 존재해야 함", () => {
      expect(translations.en).toBeDefined();
      expect(translations.ko).toBeDefined();
      expect(translations.ja).toBeDefined();
    });

    it("영어와 한국어 번역이 동일한 키를 가져야 함", () => {
      const enKeys = getAllKeys(translations.en);
      const koKeys = getAllKeys(translations.ko);

      if (!arraysEqual(enKeys, koKeys)) {
        const { onlyInFirst, onlyInSecond } = findArrayDifferences(
          enKeys,
          koKeys,
          "en",
          "ko"
        );

        let errorMessage = "영어와 한국어 번역 키가 일치하지 않습니다:\n";

        if (onlyInFirst.length > 0) {
          errorMessage += `\n영어에만 있는 키 (${onlyInFirst.length}개):\n`;
          errorMessage += onlyInFirst.map((key) => `  - ${key}`).join("\n");
        }

        if (onlyInSecond.length > 0) {
          errorMessage += `\n\n한국어에만 있는 키 (${onlyInSecond.length}개):\n`;
          errorMessage += onlyInSecond.map((key) => `  - ${key}`).join("\n");
        }

        throw new Error(errorMessage);
      }

      expect(arraysEqual(enKeys, koKeys)).toBe(true);
    });

    it("영어와 일본어 번역이 동일한 키를 가져야 함", () => {
      const enKeys = getAllKeys(translations.en);
      const jaKeys = getAllKeys(translations.ja);

      if (!arraysEqual(enKeys, jaKeys)) {
        const { onlyInFirst, onlyInSecond } = findArrayDifferences(
          enKeys,
          jaKeys,
          "en",
          "ja"
        );

        let errorMessage = "영어와 일본어 번역 키가 일치하지 않습니다:\n";

        if (onlyInFirst.length > 0) {
          errorMessage += `\n영어에만 있는 키 (${onlyInFirst.length}개):\n`;
          errorMessage += onlyInFirst.map((key) => `  - ${key}`).join("\n");
        }

        if (onlyInSecond.length > 0) {
          errorMessage += `\n\n일본어에만 있는 키 (${onlyInSecond.length}개):\n`;
          errorMessage += onlyInSecond.map((key) => `  - ${key}`).join("\n");
        }

        throw new Error(errorMessage);
      }

      expect(arraysEqual(enKeys, jaKeys)).toBe(true);
    });

    it("한국어와 일본어 번역이 동일한 키를 가져야 함", () => {
      const koKeys = getAllKeys(translations.ko);
      const jaKeys = getAllKeys(translations.ja);

      if (!arraysEqual(koKeys, jaKeys)) {
        const { onlyInFirst, onlyInSecond } = findArrayDifferences(
          koKeys,
          jaKeys,
          "ko",
          "ja"
        );

        let errorMessage = "한국어와 일본어 번역 키가 일치하지 않습니다:\n";

        if (onlyInFirst.length > 0) {
          errorMessage += `\n한국어에만 있는 키 (${onlyInFirst.length}개):\n`;
          errorMessage += onlyInFirst.map((key) => `  - ${key}`).join("\n");
        }

        if (onlyInSecond.length > 0) {
          errorMessage += `\n\n일본어에만 있는 키 (${onlyInSecond.length}개):\n`;
          errorMessage += onlyInSecond.map((key) => `  - ${key}`).join("\n");
        }

        throw new Error(errorMessage);
      }

      expect(arraysEqual(koKeys, jaKeys)).toBe(true);
    });

    it("모든 언어가 동일한 수의 번역 키를 가져야 함", () => {
      const enKeys = getAllKeys(translations.en);
      const koKeys = getAllKeys(translations.ko);
      const jaKeys = getAllKeys(translations.ja);

      expect(koKeys.length).toBe(enKeys.length);
      expect(jaKeys.length).toBe(enKeys.length);
    });
  });

  describe("번역 값 검증", () => {
    it("모든 번역 값이 비어있지 않아야 함", () => {
      supportedLocales.forEach((locale) => {
        const keys = getAllKeys(translations[locale]);

        keys.forEach((key) => {
          const value = key.split(".").reduce((obj: any, k: string) => {
            return obj?.[k];
          }, translations[locale]);

          expect(value).toBeTruthy();
          expect(typeof value).toBe("string");
          expect(value.trim().length).toBeGreaterThan(0);
        });
      });
    });

    it("플레이스홀더가 모든 언어에서 일관되게 사용되어야 함", () => {
      const enKeys = getAllKeys(translations.en);

      enKeys.forEach((key) => {
        const enValue = key.split(".").reduce((obj: any, k: string) => {
          return obj?.[k];
        }, translations.en);

        // 영어 번역에서 플레이스홀더 추출 ({{variableName}} 형식)
        const placeholderRegex = /\{\{(\w+)\}\}/g;
        const enPlaceholders = [...enValue.matchAll(placeholderRegex)].map(
          (match) => match[1]
        );

        if (enPlaceholders.length > 0) {
          // 다른 언어들도 동일한 플레이스홀더를 가져야 함
          supportedLocales.forEach((locale) => {
            if (locale === "en") return;

            const value = key.split(".").reduce((obj: any, k: string) => {
              return obj?.[k];
            }, translations[locale]);

            const placeholders = [...value.matchAll(placeholderRegex)].map(
              (match) => match[1]
            );

            expect(placeholders.sort()).toEqual(enPlaceholders.sort());
          });
        }
      });
    });
  });

  describe("필수 섹션 존재 확인", () => {
    const requiredSections = [
      "common",
      "auth",
      "dashboard",
      "addSubscription",
      "permissions",
      "navigation",
      "settings",
      "subscriptionDetails",
      "errors",
      "toast",
      "emptyState",
      "agreement",
    ];

    requiredSections.forEach((section) => {
      it(`모든 언어에 '${section}' 섹션이 존재해야 함`, () => {
        supportedLocales.forEach((locale) => {
          expect(translations[locale]).toHaveProperty(section);
          expect(
            translations[locale][section as keyof typeof translations.en]
          ).toBeDefined();
        });
      });
    });
  });

  describe("특정 필수 키 존재 확인", () => {
    const criticalKeys = [
      "common.appName",
      "common.ok",
      "common.cancel",
      "auth.loginScreen.welcome",
      "dashboard.title",
      "addSubscription.title",
      "settings.title",
      "errors.generic",
    ];

    criticalKeys.forEach((keyPath) => {
      it(`모든 언어에 '${keyPath}' 키가 존재해야 함`, () => {
        supportedLocales.forEach((locale) => {
          const value = keyPath.split(".").reduce((obj: any, k: string) => {
            return obj?.[k];
          }, translations[locale]);

          expect(value).toBeDefined();
          expect(typeof value).toBe("string");
          expect(value.trim().length).toBeGreaterThan(0);
        });
      });
    });
  });
});
