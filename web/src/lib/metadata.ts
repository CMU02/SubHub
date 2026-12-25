// 언어별 제목·설명·주소(canonical, hreflang)·공유 정보
import type { Metadata } from "next";
import { LOCALES, type Locale, PATHS, type Page, SITE_URL } from "@/content/locales";

const OG_LOCALE: Record<Locale, string> = { ko: "ko_KR", en: "en_US", ja: "ja_JP" };

// 세 언어 밖의 방문자에게는 영어 페이지를 권함
export const languageAlternates = (paths: Record<Locale, string>) => ({
  ...paths,
  "x-default": paths.en,
});

export function pageMetadata(
  page: Page,
  locale: Locale,
  text: { title: string; description: string },
): Metadata {
  const paths = PATHS[page];
  return {
    metadataBase: new URL(SITE_URL),
    ...text,
    alternates: {
      canonical: paths[locale],
      languages: languageAlternates(paths),
    },
    openGraph: {
      ...text,
      type: "website",
      siteName: "SubHub",
      url: paths[locale],
      locale: OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      images: [{ url: `/og/${locale}.png`, width: 1200, height: 630, alt: text.title }],
    },
    twitter: { card: "summary_large_image" },
  };
}
