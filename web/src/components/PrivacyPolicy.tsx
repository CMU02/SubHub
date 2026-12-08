// 개인정보처리방침 웹 페이지 (스토어 등록용 URL). 문구는 앱과 같은 app/locales/*.json의 privacyPolicy를 그대로 써서
// 앱 화면(app/screens/PrivacyPolicyScreen.tsx)과 내용이 어긋나지 않게 함. 법률 문서라 합니다체를 그대로 둠
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import en from "../../../app/locales/en.json";
import ja from "../../../app/locales/ja.json";
import ko from "../../../app/locales/ko.json";

const LOCALES = { ko, en, ja } as const;
type Locale = keyof typeof LOCALES;

// 경로: 한국어는 /privacy, 나머지는 /privacy/en·/privacy/ja
const LANGUAGES: { locale: Locale; label: string; href: string }[] = [
  { locale: "ko", label: "한국어", href: "/privacy" },
  { locale: "en", label: "English", href: "/privacy/en" },
  { locale: "ja", label: "日本語", href: "/privacy/ja" },
];

// 앱 화면과 같은 문의처
const DEVELOPER = "CMU02";
const CONTACT_EMAIL = "hyeonjun1968@naver.com";

export function privacyMetadata(locale: Locale): Metadata {
  const messages = LOCALES[locale];
  return {
    title: `${messages.settings.privacyPolicy} | SubHub`,
    description: messages.privacyPolicy.intro,
    alternates: {
      languages: Object.fromEntries(LANGUAGES.map((l) => [l.locale, l.href])),
    },
  };
}

function Heading({ children }: { children: ReactNode }) {
  return <h2 className="mt-10 mb-3 text-lg font-semibold">{children}</h2>;
}

function List({ items, marker }: { items: string[]; marker: "check" | "dot" }) {
  return (
    <ul className="mt-3 space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span
            aria-hidden
            className="mt-[0.15em] w-4 shrink-0 text-center text-zinc-500 dark:text-zinc-400"
          >
            {marker === "check" ? "✓" : "•"}
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function PrivacyPolicy({ locale }: { locale: Locale }) {
  const messages = LOCALES[locale];
  const p = messages.privacyPolicy;

  return (
    // 루트 레이아웃의 html lang은 하나뿐이라 본문 언어는 여기서 지정함
    <div lang={locale} className="flex flex-1 justify-center bg-background text-foreground">
      <main
        // 한국어는 어절 단위로 줄을 바꿈. 일본어는 띄어쓰기가 없어 keep-all이면 쉼표에서만 끊기므로 기본 규칙을 씀
        className={`w-full max-w-2xl px-5 py-12 text-[16px] leading-[1.75] wrap-break-word sm:py-16 ${locale === "ko" ? "break-keep" : ""}`}
      >
        <nav aria-label="Language" className="mb-10 flex gap-4 text-sm">
          {LANGUAGES.map((l) =>
            l.locale === locale ? (
              <span key={l.locale} aria-current="page" className="font-semibold">
                {l.label}
              </span>
            ) : (
              <Link
                key={l.locale}
                href={l.href}
                hrefLang={l.locale}
                className="text-zinc-500 underline-offset-4 hover:underline dark:text-zinc-400"
              >
                {l.label}
              </Link>
            ),
          )}
        </nav>

        <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">SubHub</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">
          {messages.settings.privacyPolicy}
        </h1>
        <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">{p.effectiveDate}</p>

        <p className="mt-8">{p.intro}</p>

        <Heading>{p.section1Title}</Heading>
        <p>{p.section1Content}</p>

        <Heading>{p.section2Title}</Heading>
        <p>{p.section2Intro}</p>
        <List
          marker="check"
          items={[
            p.section2Purpose,
            p.section2Promise1,
            p.section2Promise2,
            p.section2Promise3,
            p.section2Promise4,
          ]}
        />

        <h3 className="mt-6 font-semibold">{p.section2ThirdPartyTitle}</h3>
        <List
          marker="dot"
          items={[
            p.section2ThirdPartyProvider,
            p.section2ThirdPartyPurpose,
            p.section2ThirdPartyItems,
            p.section2ThirdPartyRetention,
            p.section2ThirdPartyTransfer,
            p.section2ThirdPartyNote,
          ]}
        />

        <Heading>{p.section3Title}</Heading>
        <p>{p.section3Intro}</p>
        <List marker="dot" items={[p.section3Right1, p.section3Right2]} />

        <Heading>{p.section4Title}</Heading>
        <p>{p.section4Content}</p>
        <div className="mt-4 rounded-xl bg-zinc-100 px-5 py-4 dark:bg-zinc-900">
          <p>
            {p.developer}: {DEVELOPER}
          </p>
          <p>
            {p.email}:{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>

        <Heading>{p.section5Title}</Heading>
        <p>{p.section5Content}</p>
      </main>
    </div>
  );
}
