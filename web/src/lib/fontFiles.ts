// scripts/build-fonts.py가 만든 파일. 직접 고치지 않음
import type { Locale } from "@/content/locales";

/** 첫 화면에 바로 쓰여 미리 받는 글꼴 조각 */
export const FONT_PRELOADS: Record<Locale, readonly string[]> = {
  ko: [
    "/fonts/paperlogy/shared-400.555c98be.woff2",
    "/fonts/paperlogy/shared-600.6d0ed445.woff2",
    "/fonts/paperlogy/shared-700.f68b1121.woff2",
    "/fonts/paperlogy/ko-400.12e31f6d.woff2",
    "/fonts/paperlogy/ko-600.e56c7a47.woff2",
    "/fonts/paperlogy/ko-700.8d02a05a.woff2",
  ],
  en: [
    "/fonts/paperlogy/shared-400.555c98be.woff2",
    "/fonts/paperlogy/shared-600.6d0ed445.woff2",
    "/fonts/paperlogy/shared-700.f68b1121.woff2",
  ],
  ja: [
    "/fonts/paperlogy/shared-400.555c98be.woff2",
    "/fonts/paperlogy/shared-600.6d0ed445.woff2",
    "/fonts/paperlogy/shared-700.f68b1121.woff2",
    "/fonts/paperlogy/ja-400.13ef44ef.woff2",
    "/fonts/paperlogy/ja-600.5fd96114.woff2",
    "/fonts/paperlogy/ja-700.c53a6445.woff2",
  ],
};
