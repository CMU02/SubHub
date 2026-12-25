// 홈의 "아이콘 판" (DESIGN.md "Icon Grid"). 화면과 무관한 순수 함수.
// - 구독마다 같은 크기의 칸 하나. 결제일 순. 싼 구독도, 구독이 많아도 숨지 않음
// - 한 페이지에 다 안 들어가면 휴대폰 홈 화면처럼 옆으로 넘김. 가까운 결제가 늘 첫 페이지에 옴
// - 누른 칸의 줄 바로 아래에 카드가 펼쳐짐. 한 번에 하나만

/** 치수 (pt) */
export const GRID = {
  /** 화면 양 끝 여백 */
  inset: 16,
  gap: 11,
  rowGap: 12,
  tile: 64,
  /** 펼친 카드 */
  panelHeight: 132,
  /** 네 칸으로 나눌 때 칸이 이보다 좁으면 세 칸 */
  minCell: 72,
  /** 페이지 점과 그 위 여백 */
  dots: 28,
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

/** 처음 펼쳐 둘 구독. 한 줄뿐이면 화면이 비어 보이므로 다음 결제를 펼쳐 둠 */
export const initialOpenId = (ids: readonly string[], columns: number): string | null =>
  ids.length > 0 && ids.length <= columns ? ids[0] : null;

/** row번째 줄 아래에 펼친 카드의 아래 끝 (판 위에서부터, 움직임이 끝난 뒤) */
export const openPanelBottom = ({ row, cellHeight }: { row: number; cellHeight: number }): number =>
  (row + 1) * (cellHeight + GRID.rowGap) + GRID.panelHeight;

const MIN_ROWS = 2;
const DEFAULT_ROWS = 3;

/** 한 페이지의 줄 수: 스크롤하지 않고 탭 바 위에 다 보이는 만큼 */
export const rowsPerPage = ({
  space,
  cellHeight,
}: {
  /** 판 위에서 탭 바(와 + 버튼) 위까지 */
  space: number;
  cellHeight: number;
}): number =>
  cellHeight <= 0
    ? DEFAULT_ROWS
    : Math.max(
        MIN_ROWS,
        Math.floor((space - GRID.dots + GRID.rowGap) / (cellHeight + GRID.rowGap)),
      );

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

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
