import { describe, expect, test } from "bun:test";
import { dayRange, layoutRoute, stopX, type RoutePayment } from "../route";

// iPhone 393pt: 카드 inset 16 + padding 16 → 트랙 폭 329
const W = 329;
const pay = (name: string, daysUntil: number, amountKrw = 10000): RoutePayment => ({
  id: name, name, amountKrw, color: "#000", daysUntil,
});

describe("기본 6개 (Figma Home default, 2026-11-23)", () => {
  const layout = layoutRoute(
    [
      pay("ChatGPT Plus", 28, 29000), pay("YouTube Premium", 19, 14900),
      pay("Netflix", 12, 13500), pay("Spotify", 25, 11990),
      pay("쿠팡 와우", 2, 7890), pay("iCloud+", 5, 4400),
    ],
    { trackWidth: W },
  );
  test("오늘 점은 비어 있고 6개가 모두 라벨을 가짐", () => {
    expect(layout.origin.members).toHaveLength(0);
    expect(layout.totalCount).toBe(6);
    expect(layout.moreCount).toBe(0);
    expect(layout.stops.map((s) => [s.members[0].name, s.kind, s.side])).toEqual([
      ["쿠팡 와우", "near", "above"],
      ["iCloud+", "near", "below"],
      ["Netflix", "far", "above"],
      ["YouTube Premium", "far", "below"],
      ["Spotify", "far", "above"],
      ["ChatGPT Plus", "far", "below"],
    ]);
  });
  test("위치는 실제 날짜 그대로", () => {
    for (const s of layout.stops) expect(s.x).toBeCloseTo(stopX(s.members[0].daysUntil, W));
  });
  test("라벨은 트랙 안에 있음", () => {
    for (const s of layout.stops) {
      expect(s.labelLeft!).toBeGreaterThanOrEqual(0);
      expect(s.labelLeft! + s.labelWidth!).toBeLessThanOrEqual(W);
    }
  });
});

describe("촘촘한 13개 (Figma Home dense)", () => {
  const layout = layoutRoute(
    [
      pay("Notion", 1, 5000),
      pay("쿠팡 와우", 3, 7890), pay("Disney+", 4, 9900), pay("Watcha", 5, 7900), pay("Tving", 6, 7400),
      pay("Netflix", 12), pay("Melon", 14), pay("YouTube Premium", 19), pay("Wavve", 21),
      pay("Spotify", 25), pay("Adobe", 26), pay("ChatGPT Plus", 28), pay("iCloud+", 29),
    ],
    { trackWidth: W },
  );
  test("D-1은 오늘 점에 합쳐짐", () => {
    expect(layout.origin.members.map((m) => m.name)).toEqual(["Notion"]);
    expect(layout.origin.isToday).toBe(false);
  });
  test("D-3~6은 하나의 큰 묶음, 합계 ₩33,090", () => {
    const cluster = layout.stops[0];
    expect(cluster.kind).toBe("cluster");
    expect(dayRange(cluster.members)).toEqual({ min: 3, max: 6 });
    expect(cluster.members.reduce((s, m) => s + m.amountKrw, 0)).toBe(33090);
    expect(cluster.members[0].name).toBe("쿠팡 와우");
    expect(cluster.side).toBe("below");
  });
  test("7일 넘은 8개는 점으로, +8개 더", () => {
    expect(layout.totalCount).toBe(13);
    expect(layout.moreCount).toBe(8);
    expect(layout.stops.filter((s) => s.kind === "dot").flatMap((s) => s.members)).toHaveLength(8);
  });
});

test("오늘 결제는 오늘 점, isToday", () => {
  const layout = layoutRoute([pay("A", 0), pay("B", 10)], { trackWidth: W });
  expect(layout.origin.isToday).toBe(true);
  expect(layout.stops.map((s) => s.kind)).toEqual(["far"]);
});

test("30일 밖 결제는 빠짐", () => {
  expect(layoutRoute([pay("A", 30), pay("B", -1)], { trackWidth: W }).totalCount).toBe(0);
});

test("같은 날 두 개는 하나의 정류장", () => {
  const layout = layoutRoute([pay("A", 9), pay("B", 9)], { trackWidth: W });
  expect(layout.stops).toHaveLength(1);
  expect(layout.stops[0].kind).toBe("clusterCompact");
  expect(dayRange(layout.stops[0].members)).toEqual({ min: 9, max: 9 });
});

test("라벨은 같은 줄에서 겹치지 않음 (무작위 30개 시나리오)", () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 30; n++) {
    const ps = Array.from({ length: 1 + Math.floor(rnd() * 9) }, (_, i) =>
      pay(`Svc${i}${"가".repeat(Math.floor(rnd() * 6))}`, Math.floor(rnd() * 30)),
    );
    const { stops } = layoutRoute(ps, { trackWidth: W });
    const labeled = stops.filter((s) => s.side);
    for (const a of labeled) for (const b of labeled) {
      if (a === b || a.side !== b.side) continue;
      // 먼 묶음(clusterCompact) 한 줄 라벨은 먼 라벨과 같은 높이에 그려짐
      const tier = (s: typeof a) => (s.kind === "far" || s.kind === "clusterCompact" ? "far" : "near");
      if (tier(a) !== tier(b)) continue;
      const apart = a.labelLeft! + a.labelWidth! + 10 <= b.labelLeft! || b.labelLeft! + b.labelWidth! + 10 <= a.labelLeft!;
      expect(apart).toBe(true);
    }
  }
});

describe("먼 묶음 라벨은 먼 라벨과 겹치지 않음 (렌더에서 발견한 버그)", () => {
  // 먼 묶음 한 줄 라벨은 먼 라벨과 같은 높이(선에서 14)에 그려짐
  const layout = layoutRoute(
    [
      pay("Apple Music", 3, 10900), pay("Google One", 3, 2400),
      pay("Microsoft 365", 15, 8900), pay("Dropbox", 16, 15000),
      pay("Nintendo", 20), pay("도메인", 23), pay("이름이 긴 구독", 27),
    ],
    { trackWidth: W },
  );
  const band = (kind: string) => (kind === "far" || kind === "clusterCompact" ? "far" : "near");

  test("먼 묶음이 생김", () => {
    expect(layout.stops.some((s) => s.kind === "clusterCompact")).toBe(true);
  });

  test("같은 쪽·같은 높이의 라벨 상자는 서로 겹치지 않음", () => {
    const labeled = layout.stops.filter((s) => s.side && s.kind !== "dot");
    for (const a of labeled) {
      for (const b of labeled) {
        if (a === b || a.side !== b.side || band(a.kind) !== band(b.kind)) continue;
        const aRight = a.labelLeft! + a.labelWidth!;
        const bRight = b.labelLeft! + b.labelWidth!;
        expect(a.labelLeft! >= bRight || b.labelLeft! >= aRight).toBe(true);
      }
    }
  });
});
