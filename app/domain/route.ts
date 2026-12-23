// 앞으로 30일의 결제: 홈 결제 블록(homeBlocks.ts)과 상세 화면의 작은 노선(miniRoute.ts)이 함께 쓰는 창과 타입

/** 오늘을 포함한 창의 날수 */
export const ROUTE_WINDOW_DAYS = 30;

export interface RoutePayment {
  id: string;
  name: string;
  /** 표시 통화로 환산한 금액. 환율이 없어 환산하지 못하면 null (합계에서 빠짐) */
  amount: number | null;
  /** 구독 색 */
  color: string;
  /** 0 = 오늘 */
  daysUntil: number;
  changed?: boolean;
  isNew?: boolean;
}
