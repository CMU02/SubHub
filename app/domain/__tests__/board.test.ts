import { describe, expect, test } from "bun:test";
import { type BoardPiece, boardColor, layoutBoard } from "@subhub/shared";
import { relativeLuminance } from "../tileGlyph";

const ITEMS = [
  { id: "coupang", value: 7890 },
  { id: "icloud", value: 4400 },
  { id: "netflix", value: 13500 },
  { id: "youtube", value: 14900 },
  { id: "spotify", value: 11990 },
  { id: "chatgpt", value: 29000 },
];
const SIZE = { width: 361, height: 260, gap: 6 };
const PHONE = { ...SIZE, minShare: 0.05, minWidth: 48, minHeight: 56, selectedShare: 0.36 };

const contrast = (a: string, b: string) => {
  const [x, y] = [relativeLuminance(a) ?? 0, relativeLuminance(b) ?? 0];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const area = (p: BoardPiece) => p.width * p.height;
const byId = (pieces: BoardPiece[], id: string) => {
  const piece = pieces.find((p) => p.id === id);
  if (!piece) throw new Error(`${id} 없음`);
  return piece;
};
/** 줄마다 들어 있는 조각 */
const rowsOf = (pieces: BoardPiece[]) =>
  [...new Set(pieces.map((p) => p.y))].map((y) => pieces.filter((p) => p.y === y).map((p) => p.id));

const expectTiled = (pieces: BoardPiece[], width: number, height: number, gap: number) => {
  for (const ids of rowsOf(pieces)) {
    const row = ids.map((id) => byId(pieces, id));
    const used = row.reduce((a, p) => a + p.width, 0) + gap * (row.length - 1);
    expect(used).toBeCloseTo(width, 5);
  }
  const last = pieces[pieces.length - 1];
  expect(last.y + last.height).toBeCloseTo(height, 5);
};

describe("layoutBoard", () => {
  test("결제가 없으면 조각도 없음", () => {
    expect(layoutBoard([], SIZE)).toEqual([]);
  });

  test("하나면 판을 모두 채움", () => {
    expect(layoutBoard([ITEMS[0]], SIZE)).toEqual([
      { id: "coupang", x: 0, y: 0, width: 361, height: 260 },
    ]);
  });

  test("받은 순서대로 놓고 판을 빈틈없이 채움", () => {
    const pieces = layoutBoard(ITEMS, PHONE);
    expect(pieces.map((p) => p.id)).toEqual(ITEMS.map((i) => i.id));
    expectTiled(pieces, 361, 260, 6);
  });

  test("간격이 없으면 넓이가 금액에 비례함", () => {
    const pieces = layoutBoard(ITEMS, { ...SIZE, gap: 0 });
    const total = ITEMS.reduce((a, i) => a + i.value, 0);
    for (const item of ITEMS) {
      expect(area(byId(pieces, item.id)) / (361 * 260)).toBeCloseTo(item.value / total, 5);
    }
  });

  test("고른 조각은 정한 비율까지 커지고 다른 조각은 같은 줄에 그대로 있음", () => {
    const rest = rowsOf(layoutBoard(ITEMS, PHONE));
    for (const { id } of ITEMS) {
      const pieces = layoutBoard(ITEMS, { ...PHONE, selectedId: id });
      expect(rowsOf(pieces)).toEqual(rest);
      expectTiled(pieces, 361, 260, 6);
      expect(area(byId(pieces, id)) / (361 * 260)).toBeGreaterThan(0.28);
      expect(Math.max(...pieces.map(area))).toBe(area(byId(pieces, id)));
    }
  });

  test("어떤 조각을 골라도 모두 누를 수 있는 크기를 지킴", () => {
    const many = Array.from({ length: 8 }, (_, i) => ({
      id: `s${i}`,
      value: i === 3 ? 90000 : 900,
    }));
    for (const selectedId of [null, ...many.map((m) => m.id)]) {
      for (const p of layoutBoard(many, { ...PHONE, selectedId })) {
        expect(p.width).toBeGreaterThanOrEqual(47.99);
        expect(p.height).toBeGreaterThanOrEqual(55.99);
      }
    }
  });

  test("고른 조각은 최소 크기를 지키고, 판이 그보다 좁아도 넘치지 않음", () => {
    const flat = Array.from({ length: 3 }, (_, i) => ({
      id: `s${i}`,
      value: i === 2 ? 90000 : 100,
    }));
    const options = { ...PHONE, selectedId: "s0", selectedMinWidth: 150, selectedMinHeight: 116 };
    const piece = byId(layoutBoard(flat, options), "s0");
    expect(piece.width).toBeGreaterThanOrEqual(149.99);
    expect(piece.height).toBeGreaterThanOrEqual(115.99);
    expectTiled(layoutBoard(flat, { ...options, width: 100, height: 90 }), 100, 90, 6);
  });

  test("금액을 모르거나 모두 0이어도 나눔", () => {
    const pieces = layoutBoard(
      ITEMS.map((i) => ({ ...i, value: 0 })),
      SIZE,
    );
    expect(pieces).toHaveLength(6);
    expectTiled(pieces, 361, 260, 6);
    for (const p of pieces) expect(area(p)).toBeGreaterThan(0);
  });
});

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
