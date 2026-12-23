// ⚠️ 개발 전용: 설정 화면 상태(Figma settings·settings-ai1·nickname·privacy·delete-confirm)를 앱을 켜자마자 열어 보는 스위치.
// - settings.logic·AppNaviContainer가 `__DEV__` 분기 안에서만 require하므로 릴리스 번들에는 들어가지 않음
// - 샘플 코드는 저장소에 쓰지 않음: 닉네임·통화(DEV_DISPLAY_CURRENCY) 저장은 메모리에서만, 광고 버튼은 아무것도 하지 않고, 모든 데이터 삭제 확인은 닫기만 함
//   (언어·테마를 직접 눌러 바꾸면 평소처럼 저장됨. 샘플이 그 값을 바꾸지는 않음)
// 처음 열 탭은 screens/upcoming-payments/devSample.ts의 DEV_INITIAL_TAB을 "Settings"로 바꿈
// 지울 때: 이 파일과 settings.logic.tsx·AppNaviContainer.tsx·stores/useSettingsStore.ts의 __DEV__ 분기만 지우면 됨

/**
 * 앱을 켤 때 열 상태. 평소에는 null(실제 데이터)
 * - list: 설정 목록 (AI 촬영 3회 모두 남음)
 * - ai1: AI 촬영 1/3 (광고 버튼)
 * - aiDone: AI 촬영 0/3, 오늘 충전도 다 씀 (광고 버튼 막힘)
 * - nickname: 닉네임 시트(iOS) / 대화상자(Android)
 * - delete: 모든 데이터 삭제 확인
 * - language / currency: 언어 / 표시 통화 고르기 시트
 * - privacy: 개인정보처리방침 (설정 스택에 쌓음)
 */
export type DevSettingsState =
  | "list"
  | "ai1"
  | "aiDone"
  | "nickname"
  | "delete"
  | "privacy"
  | "language"
  | "currency";
export const DEV_SETTINGS_AT_LAUNCH = null as DevSettingsState | null;

/** Figma처럼 "광고 개인정보 보호 옵션" 행을 늘 보여 줌 (시뮬레이터에서는 동의 양식이 없어 숨겨지므로) */
export const DEV_SHOW_AD_PRIVACY = DEV_SETTINGS_AT_LAUNCH != null;

/** true면 화면을 그린 뒤 맨 아래로 스크롤 (탭 바가 마지막 행을 가리지 않는지 확인용) */
export const DEV_SCROLL_TO_END = false;

/**
 * 표시 통화 덮어쓰기 (홈·결제 예정·분석·상세·설정 모두에 적용). 평소에는 null(저장된 설정)
 * - 켜 두면 저장된 통화 설정을 읽지 않고, 설정에서 통화를 골라도 메모리에서만 바뀜 (저장소에 쓰지 않음)
 * - stores/useSettingsStore.ts가 `__DEV__` 분기 안에서만 읽음
 */
export const DEV_DISPLAY_CURRENCY = null as "KRW" | "USD" | "JPY" | null;

/** 샘플의 닉네임 (Figma "사용자") */
export const DEV_NICKNAME = "사용자";

export interface DevAIPhoto {
  count: number;
  refillsLeft: number;
}

/** AI 촬영 카드 샘플 값 (null이면 실제 값) */
export const devAIPhoto = (state: DevSettingsState | null): DevAIPhoto | null => {
  switch (state) {
    case "list":
    case "nickname":
    case "delete":
    case "language":
    case "currency":
      return { count: 3, refillsLeft: 3 };
    case "ai1":
      return { count: 1, refillsLeft: 3 };
    case "aiDone":
      return { count: 0, refillsLeft: 0 };
    default:
      return null;
  }
};
