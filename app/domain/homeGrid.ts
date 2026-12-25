// 홈의 "아이콘 판" (DESIGN.md "Icon Grid"). 화면과 무관한 순수 함수.
// - 구독마다 같은 크기의 칸 하나. 결제일 순. 싼 구독도, 구독이 많아도 숨지 않음
// - 한 페이지에 다 안 들어가면 휴대폰 홈 화면처럼 옆으로 넘김. 가까운 결제가 늘 첫 페이지에 옴
// - 누른 칸의 줄 바로 아래에 카드가 펼쳐짐. 한 번에 하나만

/** 치수 (pt) */
export const GRID = {
  /** 화면 양 끝 여백 */
  inset: 16,
  gap: 11,
  /** 칸과 펼친 카드 사이, 재기 전의 줄 사이 */
  rowGap: 12,
  /** 줄 사이는 화면 높이에 맞춰 이 안에서 정함 */
  minRowGap: 8,
  maxRowGap: 48,
  /** 타일. 한 줄이 더 들어가면 minTile까지 줄임 */
  tile: 64,
  minTile: 56,
  /** 펼친 카드 */
  panelHeight: 132,
  /** 네 칸으로 나눌 때 칸이 이보다 좁으면 세 칸 */
  minCell: 72,
} as const;

/** 이 날수 안의 결제에는 타일에 D-n을 붙임 */
export const SOON_DAYS = 7;

export const gridColumns = (screenWidth: number): number =>
  (screenWidth - GRID.inset * 2 - GRID.gap * 3) / 4 < GRID.minCell ? 3 : 4;

export const gridRows = <T>(items: readonly T[], columns: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / columns) }, (_, r) =>
    items.slice(r * columns, (r + 1) * columns),
  );

export const isSoon = (daysUntil: number | null): daysUntil is number =>
  daysUntil != null && daysUntil >= 0 && daysUntil <= SOON_DAYS;

/** row번째 줄 아래에 펼친 카드의 아래 끝 (판 위에서부터, 움직임이 끝난 뒤) */
export const openPanelBottom = ({
  row,
  cellHeight,
  gap,
}: {
  row: number;
  cellHeight: number;
  gap: number;
}): number => (row + 1) * cellHeight + row * gap + GRID.rowGap + GRID.panelHeight;

const MIN_ROWS = 2;
/** 재기 전에 쓰는 값. 대부분의 휴대폰에서 맞는 줄 수 */
const DEFAULT_ROWS = 4;

export interface PageFit {
  rows: number;
  /** 줄 사이. 남는 높이를 나눠 가져 접힌 판이 탭 바 위까지 참 */
  gap: number;
  /** 한 페이지의 구독 수 */
  size: number;
  tile: number;
}

/**
 * 모두 접었을 때 스크롤하지 않고 탭 바 위를 꽉 채우는 페이지. 화면 크기마다 줄 수가 달라짐.
 * 줄 사이와 타일을 조금 줄여 한 줄이 더 들어가면 넣고, 남는 높이는 줄 사이에 나눔
 */
export const fitPage = ({
  space,
  cornerSpace,
  labelHeight,
  columns,
}: {
  /** 판 위에서 페이지 점 위까지 */
  space: number;
  /** 판 위에서 오른쪽 아래 + 버튼 위까지 (Android). 버튼이 판 밖이면 Infinity */
  cornerSpace: number;
  /** 타일 아래 이름과 요금의 높이. 글자 크기 설정에 따라 다름 */
  labelHeight: number;
  columns: number;
}): PageFit => {
  const { tile: full, minTile, minRowGap, maxRowGap, rowGap } = GRID;
  if (labelHeight <= 0) {
    return { rows: DEFAULT_ROWS, gap: rowGap, size: DEFAULT_ROWS * columns, tile: full };
  }
  const rows = Math.max(
    MIN_ROWS,
    Math.floor((space + minRowGap) / (minTile + labelHeight + minRowGap)),
  );
  const roomPerTile = (space - (rows - 1) * minRowGap) / rows - labelHeight;
  const tile = Math.max(minTile, Math.min(Math.floor(roomPerTile), full));
  const cells = rows * (tile + labelHeight);
  const gap = Math.max(minRowGap, Math.min((space - cells) / (rows - 1), maxRowGap));
  // 마지막 칸이 + 버튼에 가리면 비워 둠. 버튼이 그 자리에 앉은 것처럼 보임
  const cornerCovered = cells + (rows - 1) * gap > cornerSpace;
  return { rows, gap, size: rows * columns - (cornerCovered ? 1 : 0), tile };
};

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 메뉴에서 글자를 뺀 폭: 양옆 여백 16씩, 아이콘 20, 사이 12 */
const MENU_CHROME = 64;
/** 가장 긴 행동 문구(영어 "Delete Subscription", 17pt에서 170)가 들어가는 폭 */
const MENU_LABEL = 176;
/** 메뉴 글자를 키우는 한도 (TileMenu maxFontSizeMultiplier) */
export const MENU_FONT_SCALE = 1.3;

/** 꾹 눌러 여는 메뉴의 폭. 글자 크기를 키우면 함께 넓어짐 */
export const menuWidth = ({
  fontScale,
  screenWidth,
}: {
  fontScale: number;
  screenWidth: number;
}): number => {
  const scale = Math.min(Math.max(fontScale, 1), MENU_FONT_SCALE);
  return Math.min(MENU_CHROME + Math.ceil(MENU_LABEL * scale), screenWidth - GRID.inset * 2);
};

/** 꾹 눌러 여는 메뉴와 누른 아이콘 사이 */
const MENU_GAP = 12;

/** 메뉴의 자리: 누른 것 바로 아래. 모자라면 위. 화면 밖이나 상태 표시줄로 나가지 않음 */
export const menuPlace = ({
  anchor,
  menu,
  screen,
  top,
  bottom,
}: {
  anchor: Rect;
  menu: { width: number; height: number };
  screen: { width: number; height: number };
  /** 위아래 안전 영역 */
  top: number;
  bottom: number;
}): { x: number; y: number; above: boolean } => {
  const below = anchor.y + anchor.height + MENU_GAP;
  const lowest = screen.height - bottom - menu.height;
  const above = below > lowest;
  const y = above ? anchor.y - MENU_GAP - menu.height : below;
  return {
    x: Math.max(GRID.inset, Math.min(anchor.x, screen.width - GRID.inset - menu.width)),
    y: Math.max(top, Math.min(y, lowest)),
    above,
  };
};
