import { describe, expect, test } from "bun:test";
import { mixColors, SUBSCRIPTION_COLOR_HEXES } from "../color";
import {
  BLOCK,
  type BlockPayment,
  blockTint,
  buildDayBlocks,
  collapsedHeight,
  collapsedLayers,
  expandedLayers,
  shelfScrollOffset,
} from "../homeBlocks";
import { relativeLuminance } from "../tileGlyph";

const TODAY = new Date(2026, 10, 23);

const pay = (
  name: string,
  amount: number | null,
  daysUntil: number,
  extra: Partial<BlockPayment> = {},
): BlockPayment => ({
  id: `${name}@${daysUntil}`,
  name,
  amount,
  daysUntil,
  color: "#007AFF",
  ...extra,
});

// 시안 v5 기본: 11/25 쿠팡, 11/28 iCloud, 12/5 Netflix, 12/12 YouTube, 12/18 Spotify, 12/21 ChatGPT
const SIX = [
  pay("ChatGPT", 29000, 28),
  pay("YouTube", 14900, 19),
  pay("Netflix", 13500, 12),
  pay("Spotify", 11990, 25),
  pay("쿠팡", 7890, 2),
  pay("iCloud", 4400, 5),
];

describe("buildDayBlocks", () => {
  test("날짜 순으로 하루에 블록 하나, 그날까지 누적 금액과 비율", () => {
    const blocks = buildDayBlocks(SIX, TODAY, "KRW");
    expect(blocks.map((b) => b.daysUntil)).toEqual([2, 5, 12, 19, 25, 28]);
    expect(blocks.map((b) => b.cumulative)).toEqual([7890, 12290, 25790, 40690, 52680, 81680]);
    expect(blocks.map((b) => b.share)).toEqual([10, 15, 32, 50, 64, 100]);
    expect(blocks[0].date).toEqual(new Date(2026, 10, 25));
    expect(blocks[2].date).toEqual(new Date(2026, 11, 5));
  });

  test("키는 날짜라서 오늘이 바뀌어도 같은 날은 같은 블록", () => {
    const [a] = buildDayBlocks([pay("쿠팡", 7890, 2)], TODAY, "KRW");
    const [b] = buildDayBlocks([pay("쿠팡", 7890, 1)], new Date(2026, 10, 24), "KRW");
    expect(a.key).toBe(b.key);
  });

  test("같은 날은 한 블록에 금액 순으로 쌓고 합계를 한 번에 더함", () => {
    const [first, second] = buildDayBlocks(
      [pay("쿠팡", 7890, 2), pay("Netflix", 13500, 2), pay("iCloud", 4400, 5)],
      TODAY,
      "KRW",
    );
    expect(first.members.map((m) => m.name)).toEqual(["Netflix", "쿠팡"]);
    expect(first.total).toBe(21390);
    expect(first.rest).toEqual([]);
    expect(second.cumulative).toBe(25790);
  });

  test("3개까지는 모두, 4개부터는 금액이 큰 2개와 나머지", () => {
    const day = (n: number) =>
      buildDayBlocks(
        Array.from({ length: n }, (_, i) => pay(`s${i}`, 1000 * (i + 1), 2)),
        TODAY,
        "KRW",
      )[0];
    expect(day(3).visible).toHaveLength(3);
    expect(day(3).rest).toHaveLength(0);
    expect(day(4).visible.map((m) => m.name)).toEqual(["s3", "s2"]);
    expect(day(4).rest.map((m) => m.name)).toEqual(["s1", "s0"]);
    expect(day(4).restTotal).toBe(3000);
  });

  test("방금 추가한 구독은 금액이 작아도 묶음에 숨기지 않음", () => {
    const [b] = buildDayBlocks(
      [pay("a", 9000, 2), pay("b", 8000, 2), pay("c", 7000, 2), pay("n", 100, 2, { isNew: true })],
      TODAY,
      "KRW",
    );
    expect(b.visible.map((m) => m.name)).toEqual(["a", "n"]);
    expect(b.isNew).toBe(true);
  });

  test("환산할 수 없는 결제는 합계에서 빼고 맨 뒤에 둠", () => {
    const [b] = buildDayBlocks([pay("eur", null, 2), pay("쿠팡", 7890, 2)], TODAY, "KRW");
    expect(b.members.map((m) => m.name)).toEqual(["쿠팡", "eur"]);
    expect(b.total).toBe(7890);
  });

  test("환산할 수 있는 결제가 하나도 없는 날·묶음의 합계는 0이 아니라 null", () => {
    const [all] = buildDayBlocks([pay("e1", null, 2), pay("e2", null, 2)], TODAY, "KRW");
    expect(all.total).toBeNull();
    const [mixed] = buildDayBlocks(
      [pay("a", 9000, 2), pay("b", 8000, 2), pay("e1", null, 2), pay("e2", null, 2)],
      TODAY,
      "KRW",
    );
    expect(mixed.total).toBe(17000);
    expect(mixed.restTotal).toBeNull();
  });

  test("무료(0원)는 환산 불가와 달리 합계 0", () => {
    const [b] = buildDayBlocks([pay("무료", 0, 2), pay("무료2", 0, 2)], TODAY, "KRW");
    expect(b.total).toBe(0);
  });

  test("환산할 수 있는 금액이 하나도 없으면 비율은 null", () => {
    const [b] = buildDayBlocks([pay("eur", null, 2)], TODAY, "KRW");
    expect(b.share).toBeNull();
    expect(b.cumulative).toBe(0);
  });

  test("달러는 센트로 반올림해 부동소수점 오차가 보이지 않음", () => {
    const blocks = buildDayBlocks([pay("a", 0.1, 1), pay("b", 0.2, 2)], TODAY, "USD");
    expect(blocks[1].cumulative).toBe(0.3);
  });

  test("요금 변경 표시와 지난 날짜·30일 밖 제외", () => {
    const blocks = buildDayBlocks(
      [pay("a", 100, -1), pay("b", 100, 0, { changed: true }), pay("c", 100, 30)],
      TODAY,
      "KRW",
    );
    expect(blocks).toHaveLength(1);
    expect(blocks[0].changed).toBe(true);
  });
});

describe("블록 높이", () => {
  test("가장 비싼 날이 가장 높고 0원도 아이콘이 들어갈 높이", () => {
    expect(collapsedHeight(29000, 29000, 1)).toBe(BLOCK.collapsedMin + BLOCK.collapsedRange);
    expect(collapsedHeight(0, 29000, 1)).toBe(BLOCK.collapsedMin);
    expect(collapsedHeight(0, 0, 1)).toBe(BLOCK.collapsedMin);
    expect(collapsedHeight(7890, 29000, 1)).toBeLessThan(collapsedHeight(13500, 29000, 1));
  });

  test("층마다 아이콘이 들어가고, 층과 틈의 합이 블록 높이와 같음", () => {
    for (const amounts of [
      [13500, 7890],
      [100, 1, 1],
      [13500, 9900, 12890],
      [0, 0],
    ]) {
      const total = amounts.reduce((a, b) => a + b, 0);
      const height = collapsedHeight(total, 100000, amounts.length);
      const layers = collapsedLayers(amounts, height);
      for (const h of layers) expect(h).toBeGreaterThanOrEqual(BLOCK.layerMin);
      const sum = layers.reduce((a, b) => a + b, 0) + BLOCK.layerGap * (amounts.length - 1);
      expect(sum).toBeCloseTo(height, 5);
    }
  });

  test("펼친 층의 합도 늘 펼친 높이와 같음", () => {
    for (const [visible, hasRest] of [
      [2, false],
      [3, false],
      [2, true],
    ] as const) {
      const { header, rows, rest } = expandedLayers(visible, hasRest);
      const count = visible + (hasRest ? 1 : 0);
      expect(header + rows * visible + rest + BLOCK.layerGap * count).toBeCloseTo(BLOCK.height, 5);
    }
  });
});

describe("shelfScrollOffset: 펼친 블록이 늘 화면 안에", () => {
  const visible = (index: number, offset: number, viewport: number) => {
    const left = BLOCK.inset + index * (BLOCK.collapsed + BLOCK.gap);
    return left >= offset && left + BLOCK.expanded <= offset + viewport;
  };
  test("모든 위치와 시작점에서 보이고, 범위를 벗어나지 않음", () => {
    for (const viewport of [320, 393, 412]) {
      for (let index = 0; index < 13; index++) {
        for (const current of [0, 150, 400]) {
          const to = shelfScrollOffset({ index, count: 13, viewport, current });
          expect(visible(index, to, viewport)).toBe(true);
          expect(to).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });
  test("이미 보이면 움직이지 않음", () => {
    expect(shelfScrollOffset({ index: 1, count: 6, viewport: 393, current: 0 })).toBe(0);
  });
  test("내용이 화면보다 짧으면 0", () => {
    expect(shelfScrollOffset({ index: 1, count: 2, viewport: 393, current: 0 })).toBe(0);
  });
});

describe("블록 색", () => {
  const contrast = (a: string, b: string) => {
    const [x, y] = [relativeLuminance(a) ?? 0, relativeLuminance(b) ?? 0].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  test("mixColors", () => {
    expect(mixColors("#000000", "#FFFFFF", 0.5)).toBe("#808080");
    expect(mixColors("#FF0000", "#FFFFFF", 0)).toBe("#FFFFFF");
    expect(mixColors("이상한 값", "#FFFFFF", 0.3)).toBe("#FFFFFF");
  });
  test("구독 색 10가지 모두 라이트·다크에서 글자 대비 4.5 이상", () => {
    // DESIGN.md block-ground·block-ground-open / ink
    const modes = [
      { ground: "#DFE4EA", open: "#E6EAEF", ink: "#0F172A" },
      { ground: "#1E2835", open: "#1E2835", ink: "#E8EEF5" },
    ];
    for (const { ground, open, ink } of modes) {
      for (const color of SUBSCRIPTION_COLOR_HEXES) {
        expect(contrast(blockTint(color, ground, false), ink)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(blockTint(color, open, true), ink)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
