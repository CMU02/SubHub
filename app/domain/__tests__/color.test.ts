import { describe, expect, test } from "bun:test";
import { mixColors, paydayTint, SUBSCRIPTION_COLOR_HEXES, withAlpha } from "../color";
import { relativeLuminance } from "../tileGlyph";

describe("withAlpha", () => {
  test("6자리 hex", () => {
    expect(withAlpha("#0f172a", 0.12)).toBe("rgba(15, 23, 42, 0.12)");
    expect(withAlpha("#E8EEF5", 0.12)).toBe("rgba(232, 238, 245, 0.12)");
  });

  test("3·4·8자리 hex는 원래 알파를 버리고 새 알파 적용", () => {
    expect(withAlpha("#fff", 0.5)).toBe("rgba(255, 255, 255, 0.5)");
    expect(withAlpha("#0008", 0.2)).toBe("rgba(0, 0, 0, 0.2)");
    expect(withAlpha("#0F172A1F", 0.3)).toBe("rgba(15, 23, 42, 0.3)");
  });

  test("rgb()/rgba() 쉼표·공백 구문, 범위 밖 값은 0~255로 자름", () => {
    expect(withAlpha("rgb(1, 2, 3)", 0.1)).toBe("rgba(1, 2, 3, 0.1)");
    expect(withAlpha("rgb(1 2 3)", 0.1)).toBe("rgba(1, 2, 3, 0.1)");
    expect(withAlpha("rgba(300, 2.4, 3, 0.9)", 0.1)).toBe("rgba(255, 2, 3, 0.1)");
  });

  test("해석할 수 없으면 같은 알파의 검정으로 대체", () => {
    expect(withAlpha("oklch(0.2 0.03 260)", 0.12)).toBe("rgba(0, 0, 0, 0.12)");
    expect(withAlpha("transparent", 0.2)).toBe("rgba(0, 0, 0, 0.2)");
    expect(withAlpha("", 0.12)).toBe("rgba(0, 0, 0, 0.12)");
  });
});

describe("SUBSCRIPTION_COLOR_HEXES", () => {
  test("견본 순서대로 10가지, 모두 대문자 6자리 hex이고 겹치지 않음", () => {
    expect(SUBSCRIPTION_COLOR_HEXES).toEqual([
      "#007AFF",
      "#FF3B30",
      "#34C759",
      "#FF9500",
      "#AF52DE",
      "#FF2D55",
      "#5856D6",
      "#00C7BE",
      "#FFD60A",
      "#8E8E93",
    ]);
    for (const hex of SUBSCRIPTION_COLOR_HEXES) expect(hex).toMatch(/^#[0-9A-F]{6}$/);
    expect(new Set(SUBSCRIPTION_COLOR_HEXES).size).toBe(10);
  });
});

describe("구독 색 섞기", () => {
  const contrast = (a: string, b: string) => {
    const [x, y] = [relativeLuminance(a) ?? 0, relativeLuminance(b) ?? 0].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };

  test("mixColors", () => {
    expect(mixColors("#000000", "#FFFFFF", 0.5)).toBe("#808080");
    expect(mixColors("#FF0000", "#FFFFFF", 0)).toBe("#FFFFFF");
    expect(mixColors("이상한 값", "#FFFFFF", 0.3)).toBe("#FFFFFF");
  });

  test("결제일 칸은 구독 색 10가지 모두 라이트·다크에서 숫자 대비 4.5 이상", () => {
    // DESIGN.md payday-ground / ink
    const modes = [
      { ground: "#DFE4EA", ink: "#0F172A" },
      { ground: "#1E2835", ink: "#E8EEF5" },
    ];
    for (const { ground, ink } of modes) {
      for (const color of SUBSCRIPTION_COLOR_HEXES) {
        expect(contrast(paydayTint(color, ground), ink)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
