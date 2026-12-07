// ⚠️ 개발 전용: 인기 서비스 목록을 서버 없이 보는 스위치.
// - hooks/usePresetCatalog가 `__DEV__` 분기 안에서만 require하므로 릴리스 번들에는 들어가지 않음
// - 켜면 받아오기만 샘플로 대신함. 샘플은 기기 저장본(캐시)에 쓰지 않음. 고른 구독의 저장은 실제로 함
// 지울 때: 이 파일과 usePresetCatalog의 __DEV__ 분기만 지우면 됨

import type { PresetCatalog } from "@subhub/shared";

/** true면 서버에서 받지 않고 DEV_SAMPLE_CATALOG를 씀. 평소에는 false */
export const DEV_USE_SAMPLE_CATALOG = false as boolean;

/** 샘플 목록. 가격은 모두 예시이며 실제 공식 가격과 다를 수 있음 */
export const DEV_SAMPLE_CATALOG: PresetCatalog = {
  version: "dev-sample",
  services: [
    {
      id: "netflix",
      names: { ko: "넷플릭스", en: "Netflix", ja: "Netflix" },
      aliases: ["netflix", "넷플"],
      category: "streaming",
      color: "#FF3B30",
      icon: "tv",
      plans: [
        {
          id: "netflix-ads",
          names: { ko: "광고형 스탠다드", en: "Standard with ads", ja: "広告つきスタンダード" },
          prices: { KRW: 5500, USD: 7.99, JPY: 890 },
          isDefault: false,
        },
        {
          id: "netflix-standard",
          names: { ko: "스탠다드", en: "Standard", ja: "スタンダード" },
          prices: { KRW: 13500, USD: 17.99, JPY: 1590 },
          isDefault: true,
        },
        {
          id: "netflix-premium",
          names: { ko: "프리미엄", en: "Premium", ja: "プレミアム" },
          prices: { KRW: 17000, USD: 24.99, JPY: 2290 },
          isDefault: false,
        },
      ],
    },
    {
      id: "claude",
      names: { ko: "Claude" },
      aliases: ["클로드", "anthropic"],
      category: "productivity",
      color: "#FF9500",
      icon: "sparkles",
      plans: [
        {
          id: "claude-pro",
          names: { ko: "Pro" },
          prices: { USD: 20 },
          isDefault: true,
        },
        {
          id: "claude-max-5x",
          names: { ko: "Max 5x" },
          prices: { USD: 100 },
          isDefault: false,
        },
        {
          id: "claude-max-20x",
          names: { ko: "Max 20x" },
          prices: { USD: 200 },
          isDefault: false,
        },
      ],
    },
    {
      id: "melon",
      names: { ko: "멜론", en: "Melon", ja: "Melon" },
      aliases: ["melon"],
      category: "music",
      color: "#34C759",
      icon: "music",
      plans: [
        {
          id: "melon-streaming",
          names: { ko: "스트리밍 클럽", en: "Streaming Club" },
          prices: { KRW: 7900 },
          isDefault: true,
        },
      ],
    },
    {
      id: "icloud-plus",
      names: { ko: "iCloud+", en: "iCloud+", ja: "iCloud+" },
      aliases: ["icloud", "아이클라우드"],
      category: "cloud",
      color: "#007AFF",
      icon: "cloud",
      plans: [
        {
          id: "icloud-50gb",
          names: { ko: "50GB" },
          prices: { KRW: 1100, USD: 0.99, JPY: 150 },
          isDefault: true,
        },
        {
          id: "icloud-200gb",
          names: { ko: "200GB" },
          prices: { KRW: 4400, USD: 2.99, JPY: 450 },
          isDefault: false,
        },
        {
          id: "icloud-2tb",
          names: { ko: "2TB" },
          prices: { KRW: 14000, USD: 9.99, JPY: 1500 },
          isDefault: false,
        },
      ],
    },
    {
      id: "coupang-wow",
      names: { ko: "쿠팡 와우", en: "Coupang WOW" },
      aliases: ["coupang", "쿠팡", "와우"],
      category: "shopping",
      color: "#5856D6",
      icon: "shopping",
      plans: [
        {
          id: "coupang-wow-monthly",
          names: { ko: "와우 멤버십", en: "WOW Membership" },
          prices: { KRW: 7890 },
          isDefault: true,
        },
      ],
    },
  ],
};
