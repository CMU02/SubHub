// "한 판": 한 달 구독료를 직사각형 하나로 놓고 금액만큼 넓이를 나눔. 앱 홈과 웹 첫 화면이 함께 씀.
// - 조각은 받은 순서(결제일 순) 그대로 왼쪽에서 오른쪽, 위에서 아래로 놓음
// - 조각을 고르면 그 조각만 커짐. 줄 나누기는 고르기 전 금액으로 정하므로 다른 조각의 자리는 바뀌지 않음
// - 아주 작은 금액도 누를 수 있게 최소 크기를 줌. 이 때문에 작은 조각은 금액보다 조금 넓을 수 있음

export interface BoardItem {
  id: string;
  /** 넓이의 기준. 0이거나 음수면 가장 작은 조각으로 봄 */
  value: number;
}

export interface BoardPiece {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BoardOptions {
  width: number;
  height: number;
  gap: number;
  selectedId?: string | null;
  /** 고른 조각이 차지할 최소 비율 (0~1) */
  selectedShare?: number;
  /** 고르지 않은 조각의 최소 비율 (0~1) */
  minShare?: number;
  minWidth?: number;
  minHeight?: number;
  /** 고른 조각의 최소 크기. 안에 넣을 내용이 잘리지 않게 함 */
  selectedMinWidth?: number;
  selectedMinHeight?: number;
}

/** 조각이 이 비율(가로÷세로)에 가까워지도록 줄을 나눔 */
const TARGET_ASPECT = 1.25;

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

/** total을 weights 비율로 나누되 칸마다의 최솟값(mins)보다 작으면 최솟값으로 올리고 나머지에서 뺌 */
const distribute = (
  total: number,
  weights: readonly number[],
  mins: readonly number[],
): number[] => {
  // 최솟값을 다 줄 수 없을 만큼 좁으면 최솟값의 비율대로 나눔
  const needed = sum(mins);
  if (needed >= total) return mins.map((m) => (total * m) / needed);
  const fixed = new Set<number>();
  for (;;) {
    const free = total - sum(mins.filter((_, i) => fixed.has(i)));
    const weight = sum(weights.filter((_, i) => !fixed.has(i)));
    const next = weights.findIndex((w, i) => !fixed.has(i) && (free * w) / weight < mins[i] - 1e-9);
    if (next < 0) return weights.map((w, i) => (fixed.has(i) ? mins[i] : (free * w) / weight));
    fixed.add(next);
  }
};

/** length 안에 큰 칸 하나와 나머지 작은 칸이 간격을 두고 몇 개까지 들어가는지. 적어도 하나 */
const capacity = (length: number, gap: number, large: number, small: number): number => {
  const step = small + gap;
  return step > 0 ? Math.max(1, 1 + Math.floor((length - large) / step + 1e-9)) : length;
};

interface Split {
  score: number;
  rows: number[][];
}

/**
 * 순서를 지키며 줄을 나누는 방법 가운데 조각 모양이 가장 고른 것.
 * 한 줄에 maxColumns개, 모두 maxRows줄까지. 다 담을 수 없으면 줄 수 제한을 풂
 */
const splitRows = (
  weights: readonly number[],
  width: number,
  height: number,
  maxColumns: number,
  maxRows: number,
): number[][] => {
  const total = sum(weights);
  const count = weights.length;
  const limit = Math.max(maxRows, Math.ceil(count / maxColumns));
  const memo = new Map<string, Split | null>();

  const solve = (start: number, rowsLeft: number): Split | null => {
    if (start === count) return { score: 0, rows: [] };
    if (rowsLeft === 0) return null;
    const key = `${start}/${rowsLeft}`;
    const known = memo.get(key);
    if (known !== undefined) return known;
    let best: Split | null = null;
    for (let end = start + 1; end <= Math.min(count, start + maxColumns); end++) {
      const tail = solve(end, rowsLeft - 1);
      if (!tail) continue;
      const row = weights.slice(start, end);
      const rowWeight = sum(row);
      const rowHeight = (height * rowWeight) / total;
      const shape = sum(
        row.map((w) => {
          const off = Math.log((width * w) / rowWeight / rowHeight / TARGET_ASPECT);
          return off * off;
        }),
      );
      const score = shape + tail.score;
      if (!best || score < best.score) {
        const indexes = Array.from({ length: end - start }, (_, i) => start + i);
        best = { score, rows: [indexes, ...tail.rows] };
      }
    }
    memo.set(key, best);
    return best;
  };
  return solve(0, limit)?.rows ?? [weights.map((_, i) => i)];
};

export const layoutBoard = (items: readonly BoardItem[], options: BoardOptions): BoardPiece[] => {
  const { width, height, gap, selectedId, minWidth = 0, minHeight = 0 } = options;
  const { selectedShare = 0, minShare = 0 } = options;
  const { selectedMinWidth = minWidth, selectedMinHeight = minHeight } = options;
  if (items.length === 0 || width <= 0 || height <= 0) return [];

  const values = items.map((item) => Math.max(0, item.value));
  const total = sum(values);
  const base = values.map((v) => Math.max(total > 0 ? v / total : 1, minShare, 1e-6));
  const rows = splitRows(
    base,
    width,
    height,
    capacity(width, gap, selectedMinWidth, minWidth),
    capacity(height, gap, selectedMinHeight, minHeight),
  );

  // 고른 조각이 전체의 selectedShare가 되도록 키움. 이미 더 크면 그대로
  const selected = items.findIndex((item) => item.id === selectedId);
  const others = sum(base) - (base[selected] ?? 0);
  const weights = base.map((w, i) =>
    i === selected && others > 0 ? Math.max(w, (others * selectedShare) / (1 - selectedShare)) : w,
  );

  const heights = distribute(
    height - gap * (rows.length - 1),
    rows.map((row) => sum(row.map((i) => weights[i]))),
    rows.map((row) =>
      row.includes(selected) ? Math.max(minHeight, selectedMinHeight) : minHeight,
    ),
  );
  let y = 0;
  return rows.flatMap((row, r) => {
    const widths = distribute(
      width - gap * (row.length - 1),
      row.map((i) => weights[i]),
      row.map((i) => (i === selected ? Math.max(minWidth, selectedMinWidth) : minWidth)),
    );
    let x = 0;
    const pieces = row.map((i, c) => {
      const piece = { id: items[i].id, x, y, width: widths[c], height: heights[r] };
      x += widths[c] + gap;
      return piece;
    });
    y += heights[r] + gap;
    return pieces;
  });
};

export interface BoardColor {
  background: string;
  /** 위에 놓을 글자. dark는 짙은 글자, light는 흰 글자 */
  text: "dark" | "light";
}

const MIN_CONTRAST = 4.5;
/** 짙은 글자 색 (DESIGN.md on-light-tile) */
const DARK_TEXT = "#062B25";

const channels = (hex: string): [number, number, number] | null => {
  const match = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  return match
    ? [Number.parseInt(match[1], 16), Number.parseInt(match[2], 16), Number.parseInt(match[3], 16)]
    : null;
};

const luminance = (rgb: readonly number[]): number => {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: number, b: number): number =>
  (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const toHex = (rgb: readonly number[]): string =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

/**
 * 구독 색을 조각 바탕으로 씀. 밝은 색은 그대로 두고 짙은 글자를,
 * 나머지는 흰 글자가 4.5:1이 될 때까지만 어둡게 함
 */
export const boardColor = (color: string): BoardColor => {
  const rgb = channels(color) ?? [142, 142, 147];
  const dark = luminance(channels(DARK_TEXT) ?? [0, 0, 0]);
  // 흰 글자가 큰 글자 기준(3:1)에도 못 미치는 밝은 색만 짙은 글자로
  if (contrast(1, luminance(rgb)) < 3 && contrast(luminance(rgb), dark) >= MIN_CONTRAST) {
    return { background: toHex(rgb), text: "dark" };
  }
  let shade = rgb as readonly number[];
  while (contrast(1, luminance(shade.map(Math.round))) < MIN_CONTRAST) {
    shade = shade.map((c) => c * 0.98);
  }
  return { background: toHex(shade), text: "light" };
};
