/**
 * AsyncStorage 키 중앙 집중식 관리
 * 앱 전체에서 사용하는 모든 저장소 키를 한 곳에서 관리합니다.
 */
export const STORAGE_KEYS = {
  // AI 촬영 관련
  AI_PHOTO_COUNT: "@subhub_ai_photo_count",
  AD_REWARD_COUNT: "@subhub_ad_reward_count",
  AD_REWARD_DATE: "@subhub_ad_reward_date",
  LAST_RESET_DATE: "@subhub_last_reset_date",

  // 사용자 설정
  NICKNAME: "@subhub_nickname",
  THEME_PREFERENCE: "@subhub_theme_preference",
  LOCALE_PREFERENCE: "@subhub_locale_preference",
  /** 합계를 보여 줄 통화 ("KRW" | "USD" | "JPY" 문자열 그대로). v1과 같은 키·형식 (types/Currency.ts와 동일) */
  CURRENCY_PREFERENCE: "@subhub_currency_preference",

  // 알림 설정
  NOTIFICATION_SETTINGS: "@subhub_notification_settings",
  SCHEDULED_NOTIFICATIONS: "@subhub_scheduled_notifications",

  // 구독 데이터
  SUBSCRIPTIONS: "@subhub_subscriptions",

  // 환율 캐시 (Currency.ts의 STORAGE_KEYS.EXCHANGE_RATE_CACHE와 동일)
  EXCHANGE_RATE_CACHE: "@subhub_exchange_rate_cache",

  // 인기 서비스 목록 캐시 (사용자 데이터가 아님. 서버 GET /api/presets 응답을 그대로 저장)
  PRESET_CATALOG: "@subhub_preset_catalog",
} as const;
