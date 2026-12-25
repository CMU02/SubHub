import { describe, expect, test } from "bun:test";
import { boardColor } from "@subhub/shared";
import { relativeLuminance } from "../tileGlyph";

const contrast = (a: string, b: string) => {
  const [x, y] = [relativeLuminance(a) ?? 0, relativeLuminance(b) ?? 0];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

describe("boardColor", () => {
  const PRESETS = [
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
    "#000000",
    "#FFFFFF",
  ];

  test("모든 구독 색에서 글자 대비가 4.5:1 이상", () => {
    for (const color of PRESETS) {
      const { background, text } = boardColor(color);
      expect(contrast(background, text === "dark" ? "#062B25" : "#FFFFFF")).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });

  test("밝은 색은 바꾸지 않고, 짙은 색은 흰 글자에 맞춰 조금만 어둡게 함", () => {
    expect(boardColor("#FF9500")).toEqual({ background: "#FF9500", text: "dark" });
    expect(boardColor("#5856D6")).toEqual({ background: "#5856D6", text: "light" });
    expect(boardColor("#FF3B30").text).toBe("light");
  });

  test("읽을 수 없는 색은 회색으로 봄", () => {
    expect(boardColor("없음")).toEqual(boardColor("#8E8E93"));
  });
});
