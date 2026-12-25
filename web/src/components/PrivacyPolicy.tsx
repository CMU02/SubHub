// 개인정보처리방침 웹 페이지 (스토어 등록용 URL). 문구는 앱과 같은 app/locales/*.json의 privacyPolicy를 그대로 써서
// 앱 화면(app/screens/PrivacyPolicyScreen.tsx)과 내용이 어긋나지 않게 함. 법률 문서라 합니다체를 그대로 둠
import type { Metadata } from "next";
import type { ReactNode } from "react";
import SubHubLogo from "@/components/SubHubLogo";
import { LANGUAGE_NAMES, LOCALES, type Locale, PATHS } from "@/content/locales";
import { pageMetadata } from "@/lib/metadata";
import { POLICY_DESCRIPTIONS, POLICY_MESSAGES, POLICY_TITLES } from "@/lib/policy";

// 앱 화면과 같은 문의처
const DEVELOPER = "CMU02";
const CONTACT_EMAIL = "hyeonjun1968@naver.com";

export function privacyMetadata(locale: Locale): Metadata {
  return pageMetadata("privacy", locale, {
    title: `${POLICY_TITLES[locale]} | SubHub`,
    description: POLICY_DESCRIPTIONS[locale],
  });
}

function Heading({ children }: { children: ReactNode }) {
  return <h2 className="mt-10 mb-3 text-lg font-semibold">{children}</h2>;
}

function List({ items, marker }: { items: string[]; marker: "check" | "dot" }) {
  return (
    <ul className="mt-3 space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden className="mt-[0.15em] w-4 shrink-0 text-center text-ink-2">
            {marker === "check" ? "✓" : "•"}
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function PrivacyPolicy({ locale }: { locale: Locale }) {
  const p = POLICY_MESSAGES[locale];

  return (
    <div className="flex min-h-svh justify-center">
      <main className="w-full max-w-2xl px-5 py-8 text-[16px] leading-[1.75] sm:py-12">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-x-6">
          <a
            href={PATHS.home[locale]}
            className="flex h-11 items-center gap-2 text-[18px] font-semibold"
          >
            <SubHubLogo className="size-6 text-brand" />
            SubHub
          </a>
          <nav aria-label="Language" className="-mx-2 flex text-sm">
            {/* 언어마다 루트 레이아웃이 달라 페이지를 새로 받으므로 next/link를 쓰지 않음 */}
            {LOCALES.map((l) => (
              <a
                key={l}
                href={PATHS.privacy[l]}
                hrefLang={l}
                lang={l}
                aria-current={l === locale ? "page" : undefined}
                className="flex h-11 items-center px-2 text-ink-2 underline-offset-4 hover:underline aria-[current=page]:font-semibold aria-[current=page]:text-ink"
              >
                {LANGUAGE_NAMES[l]}
              </a>
            ))}
          </nav>
        </div>

        <h1 className="text-3xl font-bold tracking-tight">{POLICY_TITLES[locale]}</h1>
        <p className="mt-3 text-sm text-ink-2">{p.effectiveDate}</p>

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
        <div className="mt-4 rounded-panel bg-surface px-5 py-4">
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
