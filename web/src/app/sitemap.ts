// 검색엔진에 알리는 주소 목록: /sitemap.xml. 언어가 다른 같은 페이지끼리 hreflang으로 잇는다
import type { MetadataRoute } from "next";
import { LOCALES, PATHS, SITE_URL } from "@/content/locales";
import { languageAlternates } from "@/lib/metadata";

export const dynamic = "force-static";

// 페이지의 canonical과 같은 모양: 첫 화면은 끝에 /가 없음
const absolute = (path: string) => new URL(path, SITE_URL).href.replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.values(PATHS).flatMap((paths) => {
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(paths)).map(([lang, path]) => [lang, absolute(path)]),
    );
    return LOCALES.map((locale) => ({ url: absolute(paths[locale]), alternates: { languages } }));
  });
}
