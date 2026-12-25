// 검색엔진이 읽는 앱 정보(schema.org). 평점과 리뷰는 확인된 값이 없어 넣지 않음
import { APP_STORE_URL, GOOGLE_PLAY_URL, LANDING } from "@/content/landing";
import { LOCALES, type Locale, PATHS, SITE_URL } from "@/content/locales";

export default function StructuredData({ locale }: { locale: Locale }) {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "SubHub",
        url: SITE_URL,
        inLanguage: LOCALES,
      },
      {
        "@type": "MobileApplication",
        "@id": `${SITE_URL}/#app`,
        name: "SubHub",
        url: new URL(PATHS.home[locale], SITE_URL).href,
        description: LANDING[locale].meta.description,
        image: `${SITE_URL}/og/${locale}.png`,
        operatingSystem: APP_STORE_URL ? "Android, iOS" : "Android",
        applicationCategory: "FinanceApplication",
        inLanguage: LOCALES,
        installUrl: GOOGLE_PLAY_URL,
        sameAs: [GOOGLE_PLAY_URL, APP_STORE_URL].filter(Boolean),
        offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" },
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: 저장소에 있는 문구만 넣고 <도 바꿔 적음
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
