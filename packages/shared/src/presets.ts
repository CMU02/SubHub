// 인기 서비스 목록 (서버 GET /api/presets 응답 모양). 앱·서버가 함께 씀

/** 프리셋 가격 통화 */
export type PresetCurrency = "KRW" | "USD" | "JPY";

/** 이름을 보여 줄 언어 */
export type PresetLocale = "ko" | "en" | "ja";

/** 언어별 이름. ko는 필수, en·ja는 없을 수 있음 */
export type PresetNames = { ko: string } & Partial<Record<"en" | "ja", string>>;

/** 요금제. 모두 매월 결제이고, 가격이 없는 통화는 키가 없음 */
export interface PresetPlan {
  id: string;
  names: PresetNames;
  prices: Partial<Record<PresetCurrency, number>>;
  isDefault: boolean;
}

/** 서비스 하나와 그 요금제들 */
export interface PresetService {
  id: string;
  names: PresetNames;
  aliases: string[];
  category: string;
  color: string;
  icon: string;
  plans: PresetPlan[];
}

/** 인기 서비스 목록 전체 */
export interface PresetCatalog {
  version: string;
  services: PresetService[];
}
