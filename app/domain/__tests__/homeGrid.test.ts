import { describe, expect, test } from "bun:test";
import {
  fitPage,
  GRID,
  gridColumns,
  gridRows,
  isSoon,
  menuPlace,
  menuWidth,
  openPanelBottom,
} from "../homeGrid";

describe("gridColumns", () => {
  test("보통 휴대폰은 네 칸, 아주 좁은 화면은 세 칸", () => {
    expect([320, 360, 393, 430].map((w) => gridColumns(w))).toEqual([3, 4, 4, 4]);
  });

  test("칸은 늘 타일보다 넓음", () => {
    for (let w = 320; w <= 480; w += 1) {
      const n = gridColumns(w);
      const cell = (w - GRID.inset * 2 - GRID.gap * (n - 1)) / n;
      expect(cell).toBeGreaterThanOrEqual(GRID.tile);
    }
  });
});

describe("gridRows", () => {
  test("순서를 지키며 줄로 나누고 하나도 빠뜨리지 않음", () => {
    const items = Array.from({ length: 21 }, (_, i) => i);
    const rows = gridRows(items, 4);
    expect(rows.map((r) => r.length)).toEqual([4, 4, 4, 4, 4, 1]);
    expect(rows.flat()).toEqual(items);
  });

  test("구독이 없으면 줄도 없음", () => {
    expect(gridRows([], 4)).toEqual([]);
  });
});

describe("isSoon", () => {
  test("오늘부터 7일 뒤까지만", () => {
    expect([0, 1, 7, 8, null].map((d) => isSoon(d))).toEqual([true, true, true, false, false]);
  });
});

describe("openPanelBottom", () => {
  test("그 줄까지의 칸과 간격에 카드를 더한 높이", () => {
    expect(openPanelBottom({ row: 0, cellHeight: 100, gap: 20 })).toBe(100 + 12 + 132);
    expect(openPanelBottom({ row: 2, cellHeight: 100, gap: 20 })).toBe(300 + 40 + 12 + 132);
  });
});

describe("fitPage", () => {
  // 이름과 요금 36 + 타일 64 = 칸 100
  const fit = (space: number, cornerSpace = Number.POSITIVE_INFINITY) =>
    fitPage({ space, cornerSpace, labelHeight: 36, columns: 4 });

  test("남는 높이를 줄 사이에 나눠 판을 꽉 채움", () => {
    expect(fit(441)).toEqual({ rows: 4, gap: 41 / 3, size: 16, tile: 64 });
  });

  test("타일을 조금 줄여 한 줄이 더 들어가면 넣음", () => {
    expect(fit(424)).toEqual({ rows: 4, gap: 8, size: 16, tile: 64 });
    expect(fit(392)).toEqual({ rows: 4, gap: 8, size: 16, tile: 56 });
    expect(fit(391).rows).toBe(3);
    expect(fit(391).tile).toBe(64);
  });

  test("세 줄 이상이면 어떤 높이든 빈틈없이 채우고 넘치지 않음", () => {
    for (let space = 292; space <= 900; space += 1) {
      const { rows, gap, tile } = fit(space);
      const used = rows * (tile + 36) + (rows - 1) * gap;
      expect(rows).toBeGreaterThanOrEqual(3);
      expect(used).toBeCloseTo(space, 5);
      expect(gap).toBeGreaterThanOrEqual(8);
    }
  });

  test("+ 버튼에 가리는 마지막 칸은 비움", () => {
    expect(fit(441, 400).size).toBe(15);
    expect(fit(441, 441).size).toBe(16);
  });

  test("화면이 아주 낮아도 두 줄은 둠", () => {
    expect(fit(100)).toEqual({ rows: 2, gap: 8, size: 8, tile: 56 });
  });

  test("아직 재지 못했으면 네 줄", () => {
    expect(fitPage({ space: 0, cornerSpace: 0, labelHeight: 0, columns: 4 })).toEqual({
      rows: 4,
      gap: 12,
      size: 16,
      tile: 64,
    });
  });
});

describe("menuWidth", () => {
  test("가장 긴 문구(영어 Delete Subscription, 170)가 아이콘·여백(64)과 함께 들어감", () => {
    expect(menuWidth({ fontScale: 1, screenWidth: 393 }) - 64).toBeGreaterThanOrEqual(170);
  });

  test("글자를 키우면 함께 넓어지되 글자 배율 한도(1.3)까지만", () => {
    expect(menuWidth({ fontScale: 1.3, screenWidth: 393 }) - 64).toBeGreaterThanOrEqual(170 * 1.3);
    expect(menuWidth({ fontScale: 3, screenWidth: 393 })).toBe(
      menuWidth({ fontScale: 1.3, screenWidth: 393 }),
    );
  });

  test("글자를 줄여도 좁아지지 않고, 좁은 화면에서는 양옆 여백을 남김", () => {
    expect(menuWidth({ fontScale: 0.8, screenWidth: 393 })).toBe(
      menuWidth({ fontScale: 1, screenWidth: 393 }),
    );
    expect(menuWidth({ fontScale: 1.3, screenWidth: 280 })).toBe(280 - 16 * 2);
  });
});

describe("menuPlace", () => {
  const base = {
    menu: { width: 220, height: 150 },
    screen: { width: 393, height: 852 },
    top: 59,
    bottom: 34,
  };
  const tile = (x: number, y: number) => ({ x, y, width: 64, height: 64 });

  test("자리가 있으면 아이콘 바로 아래, 왼쪽을 맞춤", () => {
    expect(menuPlace({ ...base, anchor: tile(25, 300) })).toEqual({ x: 25, y: 376, above: false });
  });

  test("오른쪽 끝에서는 화면 안으로 당김", () => {
    expect(menuPlace({ ...base, anchor: tile(304, 300) }).x).toBe(393 - 16 - 220);
  });

  test("아래가 모자라면 위에", () => {
    expect(menuPlace({ ...base, anchor: tile(25, 660) })).toEqual({ x: 25, y: 498, above: true });
  });

  test("어디에 두어도 상태 표시줄과 홈 막대에 걸치지 않음", () => {
    for (let y = 0; y <= 788; y += 1) {
      const place = menuPlace({ ...base, anchor: tile(25, y) });
      expect(place.y).toBeGreaterThanOrEqual(59);
      expect(place.y + 150).toBeLessThanOrEqual(852 - 34);
    }
  });
});
