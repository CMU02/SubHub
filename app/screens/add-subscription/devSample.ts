// ⚠️ 개발 전용: 구독 추가 흐름 화면(Figma add-method·form·form-error·category·icon·color)을 앱을 켜자마자 열어 보는 스위치.
// - AppNaviContainer·useAddSubscriptionFlow·addSubscription.logic이 `__DEV__` 분기 안에서만 require하므로 릴리스 번들에는 들어가지 않음
// - 이 스위치로 연 폼은 저장해도 저장소·알림을 건드리지 않음 (addSubscription.logic에서 저장을 건너뜀)
// 지울 때: 이 파일과 위 세 파일의 __DEV__ 분기만 지우면 됨

import type { AiFilledField, SubscriptionForm } from "../../domain/subscriptionForm";
import type { AddSubscriptionParams } from "../../navigations/types";

/**
 * 앱을 켤 때 열 상태. 평소에는 null
 * - method: 홈 + 추가 방법 시트
 * - form: 빈 폼(직접 입력) / ai: 사진으로 채운 폼 / error: 이름을 지운 오류 상태
 * - category: 카테고리 메뉴 / icon: 아이콘 선택 / color: 포인트 색상 선택
 */
export type DevAddState = "method" | "form" | "ai" | "error" | "category" | "icon" | "color";
export const DEV_ADD_AT_LAUNCH = null as DevAddState | null;

/** Figma 시안의 사진 결과 (ChatGPT Plus, $20, 생산성) */
export const DEV_AI_PARAMS: AddSubscriptionParams = {
  serviceName: "ChatGPT Plus",
  price: 20,
  currency: "USD",
  category: "productivity",
  fromAICapture: true,
};

/** Figma처럼 보이도록 덧씌우는 값 (청록·AI 아이콘·21일) */
export const DEV_FORM_OVERRIDES: Partial<SubscriptionForm> = {
  color: "#00C7BE",
  icon: "sparkles",
  paymentDate: "21",
};

/**
 * Figma는 결제 주기·결제일에도 "AI로 채움"을 붙였지만 실제 사진 결과에는 이 두 값이 없음.
 * 시안과 맞춰 보기 위해 개발 상태에서만 모든 칸에 표시
 */
export const DEV_AI_FILLED: AiFilledField[] = [
  "serviceName",
  "category",
  "price",
  "billingCycle",
  "paymentDate",
];

/** 처음 열 화면의 파라미터 (method는 null: 홈에서 시트만 엶) */
export const devLaunchParams = (state: DevAddState): AddSubscriptionParams | null =>
  state === "method" ? null : state === "form" ? {} : DEV_AI_PARAMS;

/** 앱을 켤 때 한 번만 씀: 다시 열면 평소 상태 */
let launchUsed = false;
export const takeLaunchState = (): DevAddState | null => {
  if (launchUsed || !DEV_ADD_AT_LAUNCH) return null;
  launchUsed = true;
  return DEV_ADD_AT_LAUNCH;
};

/** 추가 방법 시트를 열지 (홈 첫 렌더에서 한 번) */
let methodUsed = false;
export const takeMethodSheetAtLaunch = (): boolean => {
  if (methodUsed || DEV_ADD_AT_LAUNCH !== "method") return false;
  methodUsed = true;
  return true;
};
