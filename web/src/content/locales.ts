// 웹이 지원하는 언어와 주소. 한국어가 기본이라 앞에 언어를 붙이지 않음 (docs/adr/web/0003)
export const LOCALES = ["ko", "en", "ja"] as const;
export type Locale = (typeof LOCALES)[number];

export const SITE_URL = "https://subhub.cmu02-studio.com";

export const LANGUAGE_NAMES: Record<Locale, string> = {
  ko: "한국어",
  en: "English",
  ja: "日本語",
};

export type Page = "home" | "privacy";

// /privacy 주소 세 개는 스토어에 등록되므로 바꾸지 않음
export const PATHS: Record<Page, Record<Locale, string>> = {
  home: { ko: "/", en: "/en", ja: "/ja" },
  privacy: { ko: "/privacy", en: "/privacy/en", ja: "/privacy/ja" },
};
