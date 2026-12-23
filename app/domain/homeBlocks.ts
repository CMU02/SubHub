// 홈 결제 블록 (DESIGN.md "Payment Blocks"). 화면과 무관한 순수 함수.
// - 앞으로 30일의 결제를 날짜마다 블록 하나로 묶음. 접힌 높이 = 그날 결제 금액
// - 같은 날 결제가 여러 개면 한 블록 안에 금액 순으로 층을 쌓고, 4개부터는 2개와 나머지 묶음으로 보여 줌
// - 블록은 늘 하나가 펼쳐져 있으므로 전체 폭은 변하지 않음
import { mixColors } from "./color";
import { roundMoney } from "./money";
import { ROUTE_WINDOW_DAYS, type RoutePayment } from "./route";

export type BlockPayment = RoutePayment;

/** 치수 (pt) */
export const BLOCK = {
  /** 펼친 높이이자 줄의 높이 */
  height: 220,
  collapsed: 44,
  expanded: 204,
  gap: 6,
  /** 줄 양 끝 여백 */
  inset: 16,
  /** 접힌 높이 = min + range × (그날 금액 ÷ 가장 큰 날의 금액) */
  collapsedMin: 64,
  collapsedRange: 148,
  /** 층 하나에 아이콘(28)과 위아래 4가 들어가는 높이 */
  layerMin: 36,
  layerGap: 2,
  /** 여러 개를 펼쳤을 때 맨 위 합계 줄, 맨 아래 "외 n개" 줄 */
  header: 62,
  rest: 40,
} as const;

/** 이 수까지는 층으로 모두 보여 주고, 넘으면 두 개와 나머지로 묶음 */
export const MAX_LAYERS = 3;

export interface DayBlock<P extends BlockPayment = BlockPayment> {
  /** 날짜 키 (오늘이 바뀌어도 같은 날은 같은 키) */
  key: string;
  date: Date;
  daysUntil: number;
  /** 금액 순. 환산할 수 없는 결제는 맨 뒤 */
  members: P[];
  /** 층으로 보여 줄 결제 */
  visible: P[];
  /** "외 n개"로 묶은 결제 */
  rest: P[];
  /** 그날 합계 (표시 통화). 환산할 수 있는 결제가 하나도 없으면 null (₩0으로 보이지 않게) */
  total: number | null;
  /** "외 n개" 합계. total과 같은 규칙, 묶음이 없으면 null */
  restTotal: number | null;
  /** 오늘부터 이날까지 빠져나갈 금액 */
  cumulative: number;
  /** cumulative ÷ 30일 합계 (%). 환산할 수 있는 금액이 없으면 null */
  share: number | null;
  changed: boolean;
  isNew: boolean;
}

const sum = (payments: readonly BlockPayment[]): number =>
  payments.reduce((acc, p) => acc + (p.amount ?? 0), 0);

const totalOf = (payments: readonly BlockPayment[], display: string): number | null =>
  payments.some((p) => p.amount != null) ? roundMoney(sum(payments), display) : null;

const dayKey = (d: Date): string => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export const buildDayBlocks = <P extends BlockPayment>(
  payments: readonly P[],
  today: Date,
  display: string,
): DayBlock<P>[] => {
  const byDay = new Map<number, P[]>();
  for (const p of payments) {
    if (p.daysUntil < 0 || p.daysUntil >= ROUTE_WINDOW_DAYS) continue;
    byDay.set(p.daysUntil, [...(byDay.get(p.daysUntil) ?? []), p]);
  }
  const days = [...byDay.entries()].sort(([a], [b]) => a - b);
  const windowTotal = sum(days.flatMap(([, members]) => members));

  let running = 0;
  return days.map(([daysUntil, unsorted]) => {
    const members = [...unsorted].sort((a, b) => (b.amount ?? -1) - (a.amount ?? -1));
    const [visible, rest] = splitLayers(members);
    running += sum(members);
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + daysUntil);
    return {
      key: dayKey(date),
      date,
      daysUntil,
      members,
      visible,
      rest,
      total: totalOf(members, display),
      restTotal: totalOf(rest, display),
      cumulative: roundMoney(running, display),
      share: windowTotal > 0 ? Math.round((running / windowTotal) * 100) : null,
      changed: members.some((m) => m.changed),
      isNew: members.some((m) => m.isNew),
    };
  });
};

/** 방금 추가한 구독은 묶음 안에 숨지 않도록 두 번째 층을 양보받음 */
const splitLayers = <P extends BlockPayment>(members: P[]): [P[], P[]] => {
  if (members.length <= MAX_LAYERS) return [members, []];
  const fresh = members.find((m) => m.isNew);
  const visible =
    fresh && members.indexOf(fresh) > 1 ? [members[0], fresh] : members.slice(0, MAX_LAYERS - 1);
  return [visible, members.filter((m) => !visible.includes(m))];
};

/** 접힌 블록 높이. 층 수만큼 아이콘이 들어갈 높이보다 작아지지 않음 */
export const collapsedHeight = (total: number, maxTotal: number, layers: number): number => {
  const ratio = maxTotal > 0 ? Math.min(1, Math.max(0, total / maxTotal)) : 0;
  const scaled = BLOCK.collapsedMin + BLOCK.collapsedRange * ratio;
  return Math.max(scaled, BLOCK.layerMin * layers + BLOCK.layerGap * (layers - 1));
};

/** 접힌 블록의 층 높이: 층마다 최소 높이를 주고 남은 높이를 금액 비율로 나눔 */
export const collapsedLayers = (amounts: readonly number[], height: number): number[] => {
  const free = height - BLOCK.layerGap * (amounts.length - 1) - BLOCK.layerMin * amounts.length;
  const total = amounts.reduce((a, b) => a + b, 0);
  return amounts.map(
    (a) => BLOCK.layerMin + free * (total > 0 ? a / total : 1 / Math.max(1, amounts.length)),
  );
};

/** 여러 개를 펼쳤을 때의 높이: 합계 줄, 구독 줄(모두 같은 높이), "외 n개" 줄 */
export const expandedLayers = (
  visible: number,
  hasRest: boolean,
): { header: number; rows: number; rest: number } => {
  const rest = hasRest ? BLOCK.rest : 0;
  const gaps = BLOCK.layerGap * (visible + (hasRest ? 1 : 0));
  return {
    header: BLOCK.header,
    rows: (BLOCK.height - BLOCK.header - rest - gaps) / visible,
    rest,
  };
};

/** 펼친 블록 옆에 이웃 블록이 조금 보이게 남기는 폭 */
const PEEK = BLOCK.inset + BLOCK.gap;

/** index번째 블록을 펼쳤을 때 줄을 옮길 위치. 이미 다 보이면 그대로 */
export const shelfScrollOffset = ({
  index,
  count,
  viewport,
  current,
}: {
  index: number;
  count: number;
  viewport: number;
  current: number;
}): number => {
  const step = BLOCK.collapsed + BLOCK.gap;
  const content = BLOCK.inset * 2 + BLOCK.expanded + step * (count - 1);
  const max = Math.max(0, content - viewport);
  const left = BLOCK.inset + step * index;
  const right = left + BLOCK.expanded;
  let next = current;
  if (right + PEEK > current + viewport) next = right + PEEK - viewport;
  else if (left - PEEK < current) next = left - PEEK;
  return Math.min(max, Math.max(0, next));
};

/** 블록에 섞는 구독 색의 양. 펼치면 조금 진해짐 */
const TINT = { closed: 0.18, open: 0.32 } as const;

/** 구독 색을 바탕색에 옅게 섞은 블록 색. 위에 놓인 ink 글자가 늘 4.5:1 이상 */
export const blockTint = (color: string, ground: string, open: boolean): string =>
  mixColors(color, ground, open ? TINT.open : TINT.closed);
