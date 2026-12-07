// 설정 → "모든 데이터 삭제": 이 기기에 저장된 구독과 설정을 지움 (계정이 없으므로 기기 안 데이터가 전부)
// - 지우는 것: 구독, 닉네임, 테마·언어·통화 설정, 알림 설정·예약 기록, 환율 캐시, 인기 서비스 목록 캐시
// - 남기는 것: AI 촬영 횟수와 광고 충전 기록. 지우면 주간 충전이 바로 다시 일어나 삭제만으로 촬영 횟수를 늘릴 수 있음
// 저장소·알림 모듈을 밖에서 받아 테스트에서 실제 저장소 없이 확인함 (domain/__tests__/dataReset.test.ts)
import { STORAGE_KEYS } from "../constants/storageKeys";

type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/** 모든 데이터 삭제 때 지우는 저장소 키 */
export const WIPED_KEYS: readonly StorageKey[] = [
  STORAGE_KEYS.SUBSCRIPTIONS,
  STORAGE_KEYS.NICKNAME,
  STORAGE_KEYS.THEME_PREFERENCE,
  STORAGE_KEYS.LOCALE_PREFERENCE,
  STORAGE_KEYS.CURRENCY_PREFERENCE,
  STORAGE_KEYS.NOTIFICATION_SETTINGS,
  STORAGE_KEYS.SCHEDULED_NOTIFICATIONS,
  STORAGE_KEYS.EXCHANGE_RATE_CACHE,
  STORAGE_KEYS.PRESET_CATALOG,
];

/**
 * 지금은 쓰지 않지만 예전 버전이 남겼을 수 있는 키 (첫 실행 표시, 결제 주기 기본값). 함께 지움
 * types/Currency.ts의 BILLING_CYCLE_PREFERENCE, 지운 StartScreen의 첫 실행 키
 * (통화 설정 키는 v2에서 다시 쓰므로 WIPED_KEYS로 옮김)
 */
export const LEGACY_KEYS: readonly string[] = [
  "@subhub_first_launch",
  "@subhub_billing_cycle_preference",
];

/** 남기는 키: AI 촬영 횟수·광고 충전 기록 */
export const KEPT_KEYS: readonly StorageKey[] = [
  STORAGE_KEYS.AI_PHOTO_COUNT,
  STORAGE_KEYS.AD_REWARD_COUNT,
  STORAGE_KEYS.AD_REWARD_DATE,
  STORAGE_KEYS.LAST_RESET_DATE,
];

export interface DataResetDeps {
  removeKeys: (keys: string[]) => Promise<void>;
  /** OS에 예약된 결제 알림을 모두 취소 */
  cancelAllNotifications: () => Promise<void>;
}

/**
 * 예약된 알림을 먼저 취소한 뒤(지운 구독의 알림이 남지 않게) 저장소 키를 지움.
 * 하나라도 실패하면 예외를 그대로 올려 화면이 오류를 알리게 함
 */
export async function wipeLocalData(deps: DataResetDeps): Promise<void> {
  await deps.cancelAllNotifications();
  await deps.removeKeys([...WIPED_KEYS, ...LEGACY_KEYS]);
}
