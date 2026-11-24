// 상세 화면 머리 카드의 작은 노선 (DESIGN.md Route Map → "Detail mini route"). 화면과 무관한 순수 함수
// 오늘 점에서 다음 결제 정류장까지 민트 선, 그 뒤 30일 끝까지는 회색 선.
// 30일 안: 정류장 아래 날짜, 오른쪽 끝 "30일". 30일 밖: 끝까지 민트 선, 정류장 없이 끝에 "D-99 · 2027년 3월 2일"
import { ROUTE_WINDOW_DAYS } from "./route";

export interface MiniRoute {
  days: number;
  /** 다음 결제가 30일 안에 있어 정류장을 그리는지 */
  inWindow: boolean;
  /** 트랙에서 정류장(30일 밖이면 끝)의 위치 0~1 */
  fraction: number;
}

export const miniRoute = (days: number): MiniRoute => {
  const clamped = Math.max(0, days);
  const inWindow = clamped <= ROUTE_WINDOW_DAYS;
  return {
    days: clamped,
    inWindow,
    fraction: Math.min(clamped, ROUTE_WINDOW_DAYS) / ROUTE_WINDOW_DAYS,
  };
};

/** 트랙 위 x. 양 끝은 오늘 점 반지름만큼 안쪽 (점이 카드 안쪽 여백 밖으로 나가지 않게) */
export const miniRouteX = (fraction: number, width: number, inset: number): number =>
  inset + (width - inset * 2) * fraction;

export interface ScaleLabelInput {
  width: number;
  /** 정류장 중심 x */
  stopX: number;
  todayWidth: number;
  stopWidth: number;
  endWidth: number;
  /** 라벨끼리 띄울 최소 간격 */
  gap?: number;
}

export interface ScaleLabelLayout {
  /** 정류장 날짜 라벨 왼쪽 x (카드 안쪽으로 맞춤) */
  stopLeft: number;
  showToday: boolean;
  showEnd: boolean;
}

/**
 * 눈금 줄 "오늘 / 12월 5일 / 30일" 배치.
 * 날짜 라벨은 정류장 아래 가운데에 두되 트랙 밖으로 나가지 않게 맞추고,
 * 겹치는 쪽 끝 라벨("오늘"·"30일")은 숨김. 정류장 위치는 옮기지 않음 (Real Days)
 */
export const layoutScaleLabels = ({
  width,
  stopX,
  todayWidth,
  stopWidth,
  endWidth,
  gap = 8,
}: ScaleLabelInput): ScaleLabelLayout => {
  const stopLeft = Math.min(Math.max(stopX - stopWidth / 2, 0), Math.max(0, width - stopWidth));
  const stopRight = stopLeft + stopWidth;
  return {
    stopLeft,
    showToday: todayWidth + gap <= stopLeft,
    showEnd: stopRight + gap <= width - endWidth,
  };
};
