// 결제 노선도 배치 계산 (DESIGN.md "Route Map"). 화면과 무관한 순수 함수.
//
// 규칙 요약
// - 위치: x = 12 + (트랙 폭 − 22) × 남은 일수 ÷ 30. 위치는 실제 날짜로만 정하고 배치를 위해 옮기지 않음 (Real Days)
// - 2일 미만 간격의 정류장은 하나의 묶음(Cluster)으로 합치고, 평균 날짜에 둠
// - D-0·D-1, 또는 오늘 점에 닿는 정류장은 오늘 점(Origin)에 합침
// - 10개 이상이면 7일 넘게 남은 정류장은 라벨 없는 점(Dot)으로 줄이고 "+n개 더"를 띄움
// - 라벨은 위·아래를 번갈아 쓰고 겹치지 않음. 먼 라벨은 둘 다 막히면 점으로, 가까운 라벨은 앞 정류장과 합침

export const ROUTE_WINDOW_DAYS = 30;
export const NEAR_DAYS = 7;
export const DENSE_STOP_COUNT = 10;
export const TRACK_INSET_START = 12;
export const TRACK_INSET_TOTAL = 22;

const CLUSTER_GAP_DAYS = 2;
const DISC = 20; // 정류장 원 지름
const TODAY_DOT = 18;
const DISC_CLEARANCE = 0; // 원끼리 닿는(겹치는) 경우에만 합침
const LABEL_CLEARANCE = 10;
const NEAR_LABEL_WIDTH = 150;
const COMPACT_LABEL_WIDTH = 190;
/** "새 정류장" 캡션 폭 (Caption Strong 12, 한글 4자 + 공백) */
export const NEW_CAPTION_WIDTH = 56;

export interface RoutePayment {
  id: string;
  name: string;
  /** 묶음 합계 표시용: 표시 통화로 환산한 금액. 환율이 없어 환산하지 못하면 null (합계에서 빠짐) */
  amount: number | null;
  /** 구독 색 */
  color: string;
  /** 0 = 오늘 */
  daysUntil: number;
  changed?: boolean;
  isNew?: boolean;
}

export type Side = "above" | "below";

export type RouteStopKind =
  | "near" // 7일 이내, 큰 D-n 라벨
  | "far" // 이름만 작은 라벨
  | "cluster" // 가까운 묶음, 큰 범위 라벨 "D-3~6"
  | "clusterCompact" // 먼 묶음, 한 줄 라벨
  | "dot"; // 라벨 없는 점

export interface RouteStop<P extends RoutePayment = RoutePayment> {
  kind: RouteStopKind;
  /** 위치 계산에 쓴 날짜 (묶음은 평균) */
  day: number;
  x: number;
  members: P[];
  /** 라벨이 있으면 위·아래 */
  side?: Side;
  /** 라벨 상자 왼쪽 끝 (트랙 좌표, 카드 안쪽으로 맞춤) */
  labelLeft?: number;
  labelWidth?: number;
  /**
   * 새 정류장 캡션을 이름 옆 한 줄로 붙임 ("Notion 새 정류장").
   * 두 줄(이름 아래 캡션)로는 양쪽이 다 막혔을 때만. 새 정류장은 점으로 줄이지 않기 위함
   */
  newInline?: boolean;
}

export interface RouteOrigin<P extends RoutePayment = RoutePayment> {
  /** 오늘(D-0)·내일(D-1) 결제. 비어 있으면 그냥 오늘 점 */
  members: P[];
  isToday: boolean;
  side: Side;
}

export interface RouteLayout<P extends RoutePayment = RoutePayment> {
  origin: RouteOrigin<P>;
  stops: RouteStop<P>[];
  /** 점으로 줄인 결제 수 ("+n개 더") */
  moreCount: number;
  /** 창 안 결제 수 ("n개 정류장") */
  totalCount: number;
  /** 30일째 날짜 표시용 */
  scaleDays: readonly number[];
}

export interface RouteLayoutOptions {
  trackWidth: number;
  /** 먼 라벨 폭 측정. 기본값은 Caption 12 기준 근사치 */
  measureFarLabel?: (text: string) => number;
}

export const stopX = (day: number, trackWidth: number): number =>
  TRACK_INSET_START + ((trackWidth - TRACK_INSET_TOTAL) * day) / ROUTE_WINDOW_DAYS;

/** 먼 정류장 라벨용 짧은 이름: 첫 단어 ("YouTube Premium" → "YouTube") */
export const shortName = (name: string): string => name.trim().split(/\s+/)[0] ?? name;

/** Caption 12: 한글 약 12, 라틴·숫자 약 7 */
const defaultMeasure = (text: string): number =>
  [...text].reduce((w, ch) => w + (/[ㄱ-힝]/.test(ch) ? 12 : 7), 0);

const mean = (values: number[]): number => values.reduce((a, b) => a + b, 0) / values.length;

const groupByGap = <P extends RoutePayment>(payments: P[], gap: number): P[][] => {
  const groups: P[][] = [];
  for (const p of payments) {
    const last = groups[groups.length - 1];
    if (last && p.daysUntil - last[last.length - 1].daysUntil < gap) last.push(p);
    else groups.push([p]);
  }
  return groups;
};

interface Box {
  left: number;
  right: number;
  tier: "near" | "far";
  /** 새 정류장의 먼 라벨: 이름 아래(바깥)에 "새 정류장" 한 줄이 더 붙어 가까운 라벨 층까지 내려옴 */
  tall?: boolean;
}

const overlaps = (a: Box, b: Box): boolean =>
  (a.tier === b.tier || !!a.tall || !!b.tall) &&
  a.left < b.right + LABEL_CLEARANCE &&
  b.left < a.right + LABEL_CLEARANCE;

export const layoutRoute = <P extends RoutePayment>(
  payments: readonly P[],
  { trackWidth, measureFarLabel = defaultMeasure }: RouteLayoutOptions,
): RouteLayout<P> => {
  const inWindow = payments
    .filter((p) => p.daysUntil >= 0 && p.daysUntil < ROUTE_WINDOW_DAYS)
    .sort((a, b) => a.daysUntil - b.daysUntil || (b.amount ?? 0) - (a.amount ?? 0));

  const x0 = stopX(0, trackWidth);
  const touchesOrigin = (x: number) => x - x0 < TODAY_DOT / 2 + DISC / 2 + DISC_CLEARANCE;

  // 1. 오늘 점에 합칠 정류장
  const originMembers = inWindow.filter(
    (p) => p.daysUntil <= 1 || touchesOrigin(stopX(p.daysUntil, trackWidth)),
  );
  const rest = inWindow.filter((p) => !originMembers.includes(p));

  // 2. 날짜 간격으로 묶은 뒤, 픽셀로 아직 닿는 원을 한 번 더 묶음
  let groups = groupByGap(rest, CLUSTER_GAP_DAYS);
  const merged: P[][] = [];
  for (const g of groups) {
    const prev = merged[merged.length - 1];
    if (prev) {
      const dx =
        stopX(mean(g.map((p) => p.daysUntil)), trackWidth) -
        stopX(mean(prev.map((p) => p.daysUntil)), trackWidth);
      if (dx < DISC + DISC_CLEARANCE) {
        prev.push(...g);
        continue;
      }
    }
    merged.push([...g]);
  }
  groups = merged;

  // 3. 촘촘하면 먼 정류장은 점으로
  const dense = inWindow.length >= DENSE_STOP_COUNT;
  let moreCount = 0;

  const stops: RouteStop<P>[] = groups.map((members) => {
    const day = mean(members.map((p) => p.daysUntil));
    const x = stopX(day, trackWidth);
    const isNear = members[0].daysUntil <= NEAR_DAYS;
    // 방금 추가한 정류장은 점으로 줄이지 않음 ("새 정류장" 글자가 있어야 함)
    if (dense && !isNear && !members.some((p) => p.isNew)) {
      moreCount += members.length;
      return { kind: "dot", day, x, members };
    }
    const kind: RouteStopKind =
      members.length > 1 ? (isNear ? "cluster" : "clusterCompact") : isNear ? "near" : "far";
    return { kind, day, x, members };
  });

  // 4. 라벨 배치: 오늘 점 라벨이 있으면 위쪽을 먼저 씀, 이후 번갈아
  const placed: Array<Box & { side: Side }> = [];
  const originSide: Side = "above";
  if (originMembers.length) {
    placed.push({ side: originSide, tier: "near", left: 0, right: NEAR_LABEL_WIDTH });
  }
  let nextSide: Side = originMembers.length ? "below" : "above";

  const boxFor = (stop: RouteStop<P>): Box => {
    // 먼 묶음(clusterCompact)은 한 줄 라벨이라 먼 라벨과 같은 높이에 놓이므로 같은 층으로 비교
    const tier = stop.kind === "far" || stop.kind === "clusterCompact" ? "far" : "near";
    const tall = stop.kind === "far" && !!stop.members[0].isNew;
    const width =
      stop.kind === "far"
        ? Math.max(measureFarLabel(shortName(stop.members[0].name)), tall ? NEW_CAPTION_WIDTH : 0)
        : stop.kind === "clusterCompact"
          ? COMPACT_LABEL_WIDTH
          : NEAR_LABEL_WIDTH;
    const preferred = stop.kind === "far" ? stop.x - width / 2 : stop.x - DISC / 2;
    const left = Math.min(Math.max(preferred, 0), trackWidth - width);
    return { left, right: left + width, tier, tall };
  };

  const result: RouteStop<P>[] = [];
  for (const stop of stops) {
    if (stop.kind === "dot") {
      result.push(stop);
      continue;
    }
    const box = boxFor(stop);
    const sides: Side[] = [nextSide, nextSide === "above" ? "below" : "above"];
    const side = sides.find((s) => !placed.some((p) => p.side === s && overlaps(p, box)));
    if (side) {
      placed.push({ ...box, side });
      result.push({ ...stop, side, labelLeft: box.left, labelWidth: box.right - box.left });
      nextSide = side === "above" ? "below" : "above";
      continue;
    }
    if (box.tall) {
      // 새 정류장: 두 줄이 막히면 한 줄(이름 + 캡션)로 다시 시도
      const name = measureFarLabel(shortName(stop.members[0].name));
      const width = name + 4 + NEW_CAPTION_WIDTH;
      const left = Math.min(Math.max(stop.x - width / 2, 0), trackWidth - width);
      const inline: Box = { left, right: left + width, tier: "far" };
      const inlineSide = sides.find(
        (s) => !placed.some((p) => p.side === s && overlaps(p, inline)),
      );
      if (inlineSide) {
        placed.push({ ...inline, side: inlineSide });
        result.push({
          ...stop,
          side: inlineSide,
          labelLeft: left,
          labelWidth: width,
          newInline: true,
        });
        nextSide = inlineSide === "above" ? "below" : "above";
        continue;
      }
    }
    if (stop.kind === "far" || stop.kind === "clusterCompact") {
      // 먼 라벨(먼 묶음 포함)은 둘 다 막히면 점으로 (+n개 더에는 세지 않음: 노선에 그대로 보임)
      result.push({ ...stop, kind: "dot" });
      continue;
    }
    // 가까운 라벨은 앞 정류장과 합쳐 묶음 라벨로
    const prev = [...result].reverse().find((s) => s.kind !== "dot" && s.side);
    if (prev) {
      prev.members = [...prev.members, ...stop.members].sort((a, b) => a.daysUntil - b.daysUntil);
      prev.day = mean(prev.members.map((p) => p.daysUntil));
      prev.x = stopX(prev.day, trackWidth);
      prev.kind = "cluster";
    } else {
      result.push({ ...stop, side: sides[0] });
    }
  }

  return {
    origin: {
      members: originMembers,
      isToday: originMembers.some((p) => p.daysUntil === 0),
      side: originSide,
    },
    stops: result,
    moreCount,
    totalCount: inWindow.length,
    scaleDays: [7, 14, 21],
  };
};

/** 묶음의 남은 일수 범위. 라벨은 화면에서 번역 문구로 만듦 ("D-3~6", "D-3", "오늘 결제") */
export const dayRange = (members: readonly RoutePayment[]): { min: number; max: number } => {
  const days = members.map((m) => m.daysUntil);
  return { min: Math.min(...days), max: Math.max(...days) };
};

// ─── 날짜가 바뀔 때 노선 이동 (DESIGN.md "Route Map" motion) ───────────────────

/** 오늘이 바뀌었을 때 정류장 층을 어떻게 옮길지: 그대로 / n일 폭만큼 왼쪽으로 / 교차 페이드 */
export type RouteShift = { kind: "none" } | { kind: "slide"; dx: number } | { kind: "fade" };

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * prevDay → nextDay(둘 다 그날 0시)로 바뀔 때의 이동.
 * 하루~29일 지났으면 그 날수만큼의 폭(dx)에서 제자리로 미끄러지고,
 * 동작 줄이기가 켜져 있거나 30일 이상 지났거나 날짜가 거꾸로 가면 교차 페이드.
 */
export const routeShift = (
  prevDay: Date,
  nextDay: Date,
  trackWidth: number,
  reduceMotion: boolean,
): RouteShift => {
  // 서머타임으로 하루가 23·25시간이어도 하루로 세도록 반올림
  const days = Math.round((nextDay.getTime() - prevDay.getTime()) / DAY_MS);
  if (days === 0) return { kind: "none" };
  if (reduceMotion || days < 0 || days >= ROUTE_WINDOW_DAYS) return { kind: "fade" };
  return { kind: "slide", dx: stopX(days, trackWidth) - stopX(0, trackWidth) };
};
