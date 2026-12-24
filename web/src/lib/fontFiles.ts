// scripts/build-fonts.py가 만든 파일. 직접 고치지 않음
import type { Locale } from "@/content/locales";

/** 첫 화면에 바로 쓰여 미리 받는 글꼴 조각 */
export const FONT_PRELOADS: Record<Locale, readonly string[]> = {
  ko: [
    "/fonts/paperlogy/shared-400.555c98be.woff2",
    "/fonts/paperlogy/shared-600.6d0ed445.woff2",
    "/fonts/paperlogy/shared-700.f68b1121.woff2",
    "/fonts/paperlogy/ko-400.7a985a5c.woff2",
    "/fonts/paperlogy/ko-600.016a4967.woff2",
    "/fonts/paperlogy/ko-700.c13f217e.woff2",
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
    "/fonts/paperlogy/ja-400.5a13baf9.woff2",
    "/fonts/paperlogy/ja-600.7fa47052.woff2",
    "/fonts/paperlogy/ja-700.e856e7fd.woff2",
  ],
};
