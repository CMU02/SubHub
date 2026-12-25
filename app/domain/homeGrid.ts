// 홈의 "아이콘 판" (DESIGN.md "Icon Grid"). 화면과 무관한 순수 함수.
// - 구독마다 같은 크기의 칸 하나. 결제일 순. 싼 구독도, 구독이 많아도 숨지 않음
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
