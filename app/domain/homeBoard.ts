// 홈의 "한 판" (DESIGN.md "Payment Board"). 화면과 무관한 순수 함수.
// - 앞으로 30일의 결제마다 조각 하나. 결제일 순서로 놓고 금액만큼 넓이를 나눔
// - 조각은 늘 하나가 골라져 있고, 고른 조각만 커져 이름·금액·D-n을 보여 줌
// - 결제가 많으면 금액이 작은 것부터 "외 n개" 조각 하나로 묶음
// 배치 계산은 웹 첫 화면과 함께 쓰는 @subhub/shared의 layoutBoard
import { type BoardPiece, layoutBoard } from "@subhub/shared";
import { roundMoney } from "./money";
import { ROUTE_WINDOW_DAYS, type RoutePayment } from "./route";

/** 치수 (pt) */
export const BOARD = {
  height: 272,
  gap: 6,
  /** 화면 양 끝 여백 */
  inset: 16,
  /** 고른 조각이 차지하는 비율. 이름·금액·D-n이 모두 들어가는 크기 */
  selectedShare: 0.38,
  minShare: 0.05,
  minWidth: 48,
  minHeight: 56,
  selectedMinWidth: 148,
  selectedMinHeight: 116,
  /** 이 크기부터 접힌 조각의 아이콘 아래에 금액을 씀 */
  amountWidth: 84,
  amountHeight: 72,
  /** 낮은 조각은 이 폭부터 아이콘 옆에 금액을 씀 */
  amountBesideWidth: 128,
} as const;

/** 한 판에 놓는 조각 수. 넘으면 마지막 하나가 "외 n개" */
export const MAX_PIECES = 8;

/** "외 n개" 조각의 id */
export const REST_ID = "rest";

export interface BoardPayment<P extends RoutePayment = RoutePayment> {
  payment: P;
  date: Date;
  /** 오늘부터 이 결제일까지(같은 날 포함) 빠져나갈 금액 */
  cumulative: number;
  /** cumulative ÷ 30일 합계 (%). 환산할 수 있는 금액이 없으면 null */
  share: number | null;
}

export interface HomeBoard<P extends RoutePayment = RoutePayment> {
  /** 결제일 순. 같은 날은 금액이 큰 순 */
  pieces: BoardPayment<P>[];
  /** "외 n개"로 묶은 결제. 결제일 순 */
  rest: P[];
  /** 묶은 결제의 합계 (표시 통화). 환산할 수 있는 결제가 없으면 null (₩0으로 보이지 않게) */
  restTotal: number | null;
}

const sum = (payments: readonly RoutePayment[]): number =>
  payments.reduce((acc, p) => acc + (p.amount ?? 0), 0);

/** 판에 남길 결제: 가장 가까운 결제와 방금 추가한 결제는 늘 남기고, 나머지는 금액이 큰 순 */
const pickVisible = <P extends RoutePayment>(payments: readonly P[]): ReadonlySet<P> => {
  if (payments.length <= MAX_PIECES) return new Set(payments);
  const kept = [payments[0], ...payments.filter((p) => p.isNew)];
  const byAmount = [...payments].sort((a, b) => (b.amount ?? -1) - (a.amount ?? -1));
  return new Set([...new Set([...kept, ...byAmount])].slice(0, MAX_PIECES - 1));
};

export const buildHomeBoard = <P extends RoutePayment>(
  payments: readonly P[],
  today: Date,
  display: string,
): HomeBoard<P> => {
  const inWindow = payments
    .filter((p) => p.daysUntil >= 0 && p.daysUntil < ROUTE_WINDOW_DAYS)
    .sort((a, b) => a.daysUntil - b.daysUntil || (b.amount ?? -1) - (a.amount ?? -1));
  const visible = pickVisible(inWindow);
  const rest = inWindow.filter((p) => !visible.has(p));
  const total = sum(inWindow);

  return {
    pieces: inWindow
      .filter((p) => visible.has(p))
      .map((payment) => {
        const due = sum(inWindow.filter((p) => p.daysUntil <= payment.daysUntil));
        return {
          payment,
          date: new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate() + payment.daysUntil,
          ),
          cumulative: roundMoney(due, display),
          share: total > 0 ? Math.round((due / total) * 100) : null,
        };
      }),
    rest,
    restTotal: rest.some((p) => p.amount != null) ? roundMoney(sum(rest), display) : null,
  };
};

/** 접힌 조각에 금액을 쓸 자리. 들어갈 곳이 없으면 null */
export const amountPlace = ({
  width,
  height,
}: Pick<BoardPiece, "width" | "height">): "below" | "beside" | null => {
  if (height >= BOARD.amountHeight) return width >= BOARD.amountWidth ? "below" : null;
  return width >= BOARD.amountBesideWidth ? "beside" : null;
};

/** 조각마다의 자리. "외 n개"가 있으면 REST_ID로 맨 뒤에 옴 */
export const layoutHomeBoard = (
  board: HomeBoard,
  width: number,
  selectedId: string | null,
): BoardPiece[] =>
  layoutBoard(
    [
      ...board.pieces.map(({ payment }) => ({ id: payment.id, value: payment.amount ?? 0 })),
      ...(board.rest.length ? [{ id: REST_ID, value: board.restTotal ?? 0 }] : []),
    ],
    { ...BOARD, width, selectedId },
  );
