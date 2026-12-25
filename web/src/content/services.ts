// 랜딩에 보여 주는 예시 구독. 가격·날짜·색은 이 파일만 고치면 첫 화면, 휴대폰, 영수증, 분석, 공유 이미지에 모두 반영됨.
// 나라마다 많이 쓰는 서비스를 그 나라 통화로 적음. 합계와 비율은 여기 값으로 계산하므로 따로 적지 않음
import type { Locale } from "./locales";

export type ServiceIcon =
  | "bag"
  | "box"
  | "chat"
  | "cloud"
  | "film"
  | "monitor"
  | "music"
  | "play"
  | "star"
  | "store"
  | "tv";

export interface Service {
  id: string;
  name: string;
  /** 월 요금. 그 언어의 통화 단위 (ko 원, en 달러, ja 엔) */
  price: number;
  /** 다음 결제일 (YYYY-MM-DD). 배열도 이 순서로 둠 */
  date: string;
  /** 앱의 구독 색 (DESIGN.md의 sub-*) */
  color: string;
  icon: ServiceIcon;
}

/** 예시 화면의 오늘. 달력에서 민트로 표시됨 */
export const TODAY = "2026-11-23";

/** 촬영 섹션의 영수증에 쓰는 구독. 세 언어 모두에 있어야 함 */
export const RECEIPT_SERVICE_ID = "netflix";

/** 휴대폰 화면에서 마지막에 골라져 있는 구독. 처음에는 가장 가까운 결제가 골라져 있음 */
export const PHONE_SERVICE_ID = "netflix";

export const SERVICES: Record<Locale, readonly Service[]> = {
  ko: [
    {
      id: "coupang",
      name: "쿠팡 와우",
      price: 7890,
      date: "2026-11-25",
      color: "#FF9500",
      icon: "bag",
    },
    {
      id: "naver",
      name: "네이버 멤버십",
      price: 4900,
      date: "2026-11-28",
      color: "#34C759",
      icon: "store",
    },
    {
      id: "netflix",
      name: "넷플릭스",
      price: 13500,
      date: "2026-12-05",
      color: "#FF3B30",
      icon: "tv",
    },
    {
      id: "youtube",
      name: "유튜브 프리미엄",
      price: 14900,
      date: "2026-12-12",
      color: "#FF2D55",
      icon: "play",
    },
    {
      id: "melon",
      name: "멜론",
      price: 8690,
      date: "2026-12-18",
      color: "#00C7BE",
      icon: "music",
    },
    {
      id: "tving",
      name: "티빙",
      price: 13500,
      date: "2026-12-21",
      color: "#5856D6",
      icon: "film",
    },
  ],
  en: [
    {
      id: "prime",
      name: "Amazon Prime",
      price: 14.99,
      date: "2026-11-25",
      color: "#FF9500",
      icon: "box",
    },
    {
      id: "icloud",
      name: "iCloud+",
      price: 0.99,
      date: "2026-11-28",
      color: "#007AFF",
      icon: "cloud",
    },
    {
      id: "netflix",
      name: "Netflix",
      price: 19.99,
      date: "2026-12-05",
      color: "#FF3B30",
      icon: "tv",
    },
    {
      id: "hulu",
      name: "Hulu",
      price: 12.49,
      date: "2026-12-12",
      color: "#34C759",
      icon: "monitor",
    },
    {
      id: "spotify",
      name: "Spotify",
      price: 12.99,
      date: "2026-12-18",
      color: "#00C7BE",
      icon: "music",
    },
    {
      id: "chatgpt",
      name: "ChatGPT Plus",
      price: 20,
      date: "2026-12-21",
      color: "#5856D6",
      icon: "chat",
    },
  ],
  ja: [
    {
      id: "prime",
      name: "Amazonプライム",
      price: 600,
      date: "2026-11-25",
      color: "#FF9500",
      icon: "box",
    },
    {
      id: "icloud",
      name: "iCloud+",
      price: 180,
      date: "2026-11-28",
      color: "#007AFF",
      icon: "cloud",
    },
    {
      id: "netflix",
      name: "Netflix",
      price: 1790,
      date: "2026-12-05",
      color: "#FF3B30",
      icon: "tv",
    },
    {
      id: "youtube",
      name: "YouTube Premium",
      price: 1280,
      date: "2026-12-12",
      color: "#FF2D55",
      icon: "play",
    },
    {
      id: "spotify",
      name: "Spotify",
      price: 1080,
      date: "2026-12-18",
      color: "#34C759",
      icon: "music",
    },
    {
      id: "disney",
      name: "ディズニープラス",
      price: 1250,
      date: "2026-12-21",
      color: "#5856D6",
      icon: "star",
    },
  ],
};
