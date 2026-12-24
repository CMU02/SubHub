import { describe, expect, test } from "bun:test";
import {
  amountPlace,
  BOARD,
  buildHomeBoard,
  layoutHomeBoard,
  MAX_PIECES,
  REST_ID,
} from "../homeBoard";
import type { RoutePayment } from "../route";

const TODAY = new Date(2026, 10, 23);
/** 화면 폭 320·360·393·430에서 양 끝 여백을 뺀 폭 */
const WIDTHS = [288, 328, 361, 398];

const pay = (
  name: string,
  amount: number | null,
  daysUntil: number,
  extra: Partial<RoutePayment> = {},
): RoutePayment => ({
  id: `${name}@${daysUntil}`,
  name,
  amount,
  daysUntil,
  color: "#007AFF",
  ...extra,
});

const SIX = [
  pay("ChatGPT", 29000, 28),
  pay("YouTube", 14900, 19),
  pay("Netflix", 13500, 12),
  pay("Spotify", 11990, 25),
  pay("쿠팡", 7890, 2),
  pay("iCloud", 4400, 5),
];
/** 1일부터 하루씩, 금액은 1,000원부터 1,000원씩 */
const many = (count: number) =>
  Array.from({ length: count }, (_, i) => pay(`s${i}`, (i + 1) * 1000, i + 1));

const names = (payments: readonly RoutePayment[]) => payments.map((p) => p.name);

describe("buildHomeBoard", () => {
  test("결제일 순으로 놓고 그날까지의 금액과 비율을 계산", () => {
    const { pieces, rest, restTotal } = buildHomeBoard(SIX, TODAY, "KRW");
    expect(names(pieces.map((p) => p.payment))).toEqual([
      "쿠팡",
      "iCloud",
      "Netflix",
      "YouTube",
      "Spotify",
      "ChatGPT",
    ]);
    expect(pieces.map((p) => p.cumulative)).toEqual([7890, 12290, 25790, 40690, 52680, 81680]);
    expect(pieces.map((p) => p.share)).toEqual([10, 15, 32, 50, 64, 100]);
    expect(pieces[0].date).toEqual(new Date(2026, 10, 25));
    expect(pieces[2].date).toEqual(new Date(2026, 11, 5));
    expect(rest).toEqual([]);
    expect(restTotal).toBeNull();
  });

  test("같은 날은 금액이 큰 순이고, 그날 결제가 모두 누적에 들어감", () => {
    const { pieces } = buildHomeBoard(
      [pay("쿠팡", 7890, 2), pay("Netflix", 13500, 2), pay("iCloud", 4400, 5)],
      TODAY,
      "KRW",
    );
    expect(names(pieces.map((p) => p.payment))).toEqual(["Netflix", "쿠팡", "iCloud"]);
    expect(pieces.map((p) => p.cumulative)).toEqual([21390, 21390, 25790]);
  });

  test("30일 밖과 지난 결제는 뺌", () => {
    const { pieces } = buildHomeBoard(
      [pay("어제", 1000, -1), pay("오늘", 1000, 0), pay("29일", 1000, 29), pay("30일", 1000, 30)],
      TODAY,
      "KRW",
    );
    expect(names(pieces.map((p) => p.payment))).toEqual(["오늘", "29일"]);
  });

  test("환산할 수 없는 결제도 조각은 있고 합계에서는 빠짐", () => {
    const { pieces } = buildHomeBoard([pay("A", null, 1), pay("B", 5000, 2)], TODAY, "KRW");
    expect(pieces.map((p) => p.cumulative)).toEqual([0, 5000]);
    expect(pieces.map((p) => p.share)).toEqual([0, 100]);
    const none = buildHomeBoard([pay("A", null, 1)], TODAY, "KRW");
    expect(none.pieces[0].share).toBeNull();
  });

  test("8개까지는 모두 놓음", () => {
    const { pieces, rest } = buildHomeBoard(many(MAX_PIECES), TODAY, "KRW");
    expect(pieces).toHaveLength(MAX_PIECES);
    expect(rest).toEqual([]);
  });

  test("9개부터는 금액이 작은 것을 묶되, 가장 가까운 결제는 남김", () => {
    const { pieces, rest, restTotal } = buildHomeBoard(many(10), TODAY, "KRW");
    // s0(1,000원)은 가장 싸지만 가장 가까운 결제
    expect(names(pieces.map((p) => p.payment))).toEqual(["s0", "s4", "s5", "s6", "s7", "s8", "s9"]);
    expect(names(rest)).toEqual(["s1", "s2", "s3"]);
    expect(restTotal).toBe(9000);
    // 묶은 결제도 누적에는 들어감: 1,000 + … + 5,000
    expect(pieces[1].cumulative).toBe(15000);
  });

  test("방금 추가한 결제는 싸도 묶지 않음", () => {
    const list = many(10).map((p) => (p.name === "s2" ? { ...p, isNew: true } : p));
    const { pieces, rest } = buildHomeBoard(list, TODAY, "KRW");
    expect(names(pieces.map((p) => p.payment))).toContain("s2");
    expect(pieces).toHaveLength(MAX_PIECES - 1);
    expect(names(rest)).not.toContain("s2");
  });

  test("묶은 결제를 하나도 환산할 수 없으면 합계는 null", () => {
    const list = many(10).map((p) =>
      ["s1", "s2", "s3"].includes(p.name) ? { ...p, amount: null } : p,
    );
    expect(buildHomeBoard(list, TODAY, "KRW").restTotal).toBeNull();
  });
});

describe("amountPlace", () => {
  test("높으면 아이콘 아래, 낮고 넓으면 옆, 좁으면 쓰지 않음", () => {
    expect(amountPlace({ width: 107, height: 82 })).toBe("below");
    expect(amountPlace({ width: 361, height: 63 })).toBe("beside");
    expect(amountPlace({ width: 48, height: 143 })).toBeNull();
    expect(amountPlace({ width: 100, height: 60 })).toBeNull();
  });
});

describe("layoutHomeBoard", () => {
  test("묶음은 맨 뒤 조각", () => {
    const board = buildHomeBoard(many(10), TODAY, "KRW");
    const pieces = layoutHomeBoard(board, 361, null);
    expect(pieces).toHaveLength(MAX_PIECES);
    expect(pieces[pieces.length - 1].id).toBe(REST_ID);
  });

  test("어떤 수와 금액에서도 고른 조각에 내용이 들어가고 나머지는 누를 수 있음", () => {
    const skewed = (count: number) =>
      many(count).map((p, i) => ({ ...p, amount: i === count - 1 ? 200000 : 1000 }));
    for (const width of WIDTHS) {
      for (const list of [SIX, ...[1, 2, 3, 4, 5, 7, 8, 12].flatMap((n) => [many(n), skewed(n)])]) {
        const board = buildHomeBoard(list, TODAY, "KRW");
        for (const { payment } of board.pieces) {
          for (const p of layoutHomeBoard(board, width, payment.id)) {
            const open = p.id === payment.id;
            expect(p.width).toBeGreaterThanOrEqual(
              (open ? BOARD.selectedMinWidth : BOARD.minWidth) - 0.01,
            );
            expect(p.height).toBeGreaterThanOrEqual(
              (open ? BOARD.selectedMinHeight : BOARD.minHeight) - 0.01,
            );
          }
        }
      }
    }
  });
});
