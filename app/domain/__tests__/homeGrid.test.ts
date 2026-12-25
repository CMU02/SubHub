import { describe, expect, test } from "bun:test";
import {
  GRID,
  gridColumns,
  gridRows,
  initialOpenId,
  isSoon,
  menuPlace,
  openPanelBottom,
  rowsPerPage,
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

describe("initialOpenId", () => {
  test("한 줄에 다 들어가면 다음 결제를 펼쳐 둠", () => {
    expect(initialOpenId(["a"], 4)).toBe("a");
    expect(initialOpenId(["a", "b", "c", "d"], 4)).toBe("a");
  });

  test("두 줄부터는 모두 접어 둠", () => {
    expect(initialOpenId(["a", "b", "c", "d", "e"], 4)).toBeNull();
    expect(initialOpenId([], 4)).toBeNull();
  });
});

describe("openPanelBottom", () => {
  test("그 줄까지의 칸과 간격에 카드를 더한 높이", () => {
    expect(openPanelBottom({ row: 0, cellHeight: 100 })).toBe(100 + 12 + 132);
    expect(openPanelBottom({ row: 2, cellHeight: 100 })).toBe(300 + 36 + 132);
  });
});

describe("rowsPerPage", () => {
  const fits = (space: number) => rowsPerPage({ space, cellHeight: 100 });

  test("탭 바 위에 다 보이는 줄 수. 페이지 점 자리도 비움", () => {
    // 세 줄 324 + 점 28
    expect(fits(352)).toBe(3);
    expect(fits(351)).toBe(2);
    expect(fits(464)).toBe(4);
  });

  test("화면이 아주 낮아도 두 줄은 둠", () => {
    expect(fits(100)).toBe(2);
    expect(fits(-50)).toBe(2);
  });

  test("아직 재지 못했으면 세 줄", () => {
    expect(rowsPerPage({ space: 0, cellHeight: 0 })).toBe(3);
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
