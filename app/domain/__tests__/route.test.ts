import { describe, expect, test } from "bun:test";
import { dayRange, layoutRoute, type RoutePayment, routeShift, stopX } from "../route";

// iPhone 393pt: 카드 inset 16 + padding 16 → 트랙 폭 329
const W = 329;
const pay = (name: string, daysUntil: number, amount = 10000): RoutePayment => ({
  id: name,
  name,
  amount,
  color: "#000",
  daysUntil,
});

describe("기본 6개 (Figma Home default, 2026-11-23)", () => {
  const layout = layoutRoute(
    [
      pay("ChatGPT Plus", 28, 29000),
      pay("YouTube Premium", 19, 14900),
      pay("Netflix", 12, 13500),
      pay("Spotify", 25, 11990),
      pay("쿠팡 와우", 2, 7890),
      pay("iCloud+", 5, 4400),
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
      pay("쿠팡 와우", 3, 7890),
      pay("Disney+", 4, 9900),
      pay("Watcha", 5, 7900),
      pay("Tving", 6, 7400),
      pay("Netflix", 12),
      pay("Melon", 14),
      pay("YouTube Premium", 19),
      pay("Wavve", 21),
      pay("Spotify", 25),
      pay("Adobe", 26),
      pay("ChatGPT Plus", 28),
      pay("iCloud+", 29),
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
    expect(cluster.members.reduce((s, m) => s + (m.amount ?? 0), 0)).toBe(33090);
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
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let n = 0; n < 30; n++) {
    const ps = Array.from({ length: 1 + Math.floor(rnd() * 9) }, (_, i) =>
      pay(`Svc${i}${"가".repeat(Math.floor(rnd() * 6))}`, Math.floor(rnd() * 30)),
    );
    const { stops } = layoutRoute(ps, { trackWidth: W });
    const labeled = stops.filter((s) => s.side);
    for (const a of labeled)
      for (const b of labeled) {
        if (a === b || a.side !== b.side) continue;
        // 먼 묶음(clusterCompact) 한 줄 라벨은 먼 라벨과 같은 높이에 그려짐
        const tier = (s: typeof a) =>
          s.kind === "far" || s.kind === "clusterCompact" ? "far" : "near";
        if (tier(a) !== tier(b)) continue;
        const apart =
          a.labelLeft! + a.labelWidth! + 10 <= b.labelLeft! ||
          b.labelLeft! + b.labelWidth! + 10 <= a.labelLeft!;
        expect(apart).toBe(true);
      }
  }
});

describe("먼 묶음 라벨은 먼 라벨과 겹치지 않음 (렌더에서 발견한 버그)", () => {
  // 먼 묶음 한 줄 라벨은 먼 라벨과 같은 높이(선에서 14)에 그려짐
  const layout = layoutRoute(
    [
      pay("Apple Music", 3, 10900),
      pay("Google One", 3, 2400),
      pay("Microsoft 365", 15, 8900),
      pay("Dropbox", 16, 15000),
      pay("Nintendo", 20),
      pay("도메인", 23),
      pay("이름이 긴 구독", 27),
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

describe("새 정류장 (Figma add completion)", () => {
  // 먼 라벨 아래(바깥)에 "새 정류장" 한 줄이 붙어 가까운 라벨 높이까지 내려옴
  const payments = [
    pay("쿠팡 와우", 2, 7890),
    pay("iCloud+", 5, 4400),
    pay("Netflix", 12, 13500),
    pay("YouTube Premium", 19, 14900),
    pay("Spotify", 25, 11990),
    { ...pay("ChatGPT Plus", 28, 29000), isNew: true },
  ];
  const layout = layoutRoute(payments, { trackWidth: W });

  test("Figma처럼 ChatGPT는 아래쪽 먼 라벨, 위치는 실제 날짜", () => {
    const chat = layout.stops.find((s) => s.members[0].name === "ChatGPT Plus")!;
    expect([chat.kind, chat.side]).toEqual(["far", "below"]);
    expect(chat.x).toBeCloseTo(stopX(28, W));
    expect(chat.labelWidth!).toBeGreaterThanOrEqual(56);
    expect(chat.labelLeft! + chat.labelWidth!).toBeLessThanOrEqual(W);
  });

  test("두 줄 라벨은 같은 쪽 가까운 라벨과도 겹치지 않음", () => {
    // D-5 가까운 라벨(아래, 폭 150)과 D-8 새 정류장이 같은 쪽을 다투는 경우
    const l = layoutRoute(
      [pay("쿠팡 와우", 2), pay("iCloud+", 5), { ...pay("Notion", 8), isNew: true }],
      { trackWidth: W },
    );
    const near = l.stops.find((s) => s.members[0].name === "iCloud+")!;
    const fresh = l.stops.find((s) => s.members[0].name === "Notion")!;
    expect(fresh.x).toBeCloseTo(stopX(8, W));
    // 두 줄로는 양쪽이 막혀 한 줄("Notion 새 정류장")로 붙음. 점으로 줄지 않음
    expect([fresh.kind, fresh.newInline]).toEqual(["far", true]);
    if (fresh.side === near.side) {
      const nearRight = near.labelLeft! + near.labelWidth!;
      expect(
        fresh.labelLeft! >= nearRight + 10 ||
          fresh.labelLeft! + fresh.labelWidth! + 10 <= near.labelLeft!,
      ).toBe(true);
    }
  });
});

test("촘촘해도 새 정류장은 점으로 줄지 않음", () => {
  const many = Array.from({ length: 12 }, (_, i) => pay(`S${i}`, 2 + i * 2));
  many[10] = { ...many[10], isNew: true }; // D-22
  const l = layoutRoute(many, { trackWidth: W });
  const fresh = l.stops.find((s) => s.members.some((m) => m.isNew))!;
  expect(fresh.kind).not.toBe("dot");
  expect(fresh.side).toBeDefined();
});

describe("날짜가 바뀔 때 노선 이동 (DESIGN.md Route Map motion)", () => {
  const W = 322;
  const day = (d: number) => new Date(2026, 10, d);
  const dayWidth = stopX(1, W) - stopX(0, W);

  test("같은 날이면 움직이지 않음", () => {
    expect(routeShift(day(25), day(25), W, false)).toEqual({ kind: "none" });
  });

  test("하루 지나면 하루 폭만큼 밀림", () => {
    const s = routeShift(day(25), day(26), W, false);
    expect(s.kind).toBe("slide");
    if (s.kind === "slide") expect(s.dx).toBeCloseTo(dayWidth, 5);
  });

  test("며칠 만에 열면 그 날수만큼 밀림", () => {
    const s = routeShift(day(25), day(28), W, false);
    if (s.kind !== "slide") throw new Error("slide 아님");
    expect(s.dx).toBeCloseTo(dayWidth * 3, 5);
  });

  test("동작 줄이기가 켜져 있으면 교차 페이드", () => {
    expect(routeShift(day(25), day(26), W, true)).toEqual({ kind: "fade" });
  });

  test("창(30일) 이상 지났거나 날짜가 거꾸로 가면 교차 페이드", () => {
    expect(routeShift(day(1), new Date(2026, 11, 1), W, false)).toEqual({ kind: "fade" });
    expect(routeShift(day(26), day(25), W, false)).toEqual({ kind: "fade" });
  });

  test("서머타임처럼 하루가 23·25시간이어도 하루로 셈", () => {
    const prev = new Date(2026, 10, 25);
    const next = new Date(prev.getTime() + 23 * 3600 * 1000);
    const s = routeShift(prev, next, W, false);
    if (s.kind !== "slide") throw new Error("slide 아님");
    expect(s.dx).toBeCloseTo(dayWidth, 5);
  });
});
