// 랜딩 페이지. 문구는 content/landing.ts, 예시 구독은 content/services.ts

import Lines from "@/components/Lines";
import { Calendar } from "@/components/landing/Calendar";
import Capture from "@/components/landing/Capture";
import HeroGrid from "@/components/landing/HeroGrid";
import LanguageMenu from "@/components/landing/LanguageMenu";
import PhoneHome from "@/components/landing/PhoneHome";
import Spending from "@/components/landing/Spending";
import StoreButtons from "@/components/landing/StoreButtons";
import StructuredData from "@/components/landing/StructuredData";
import SubHubLogo from "@/components/SubHubLogo";
import { LANDING, type LandingCopy } from "@/content/landing";
import { LANGUAGE_NAMES, LOCALES, type Locale, PATHS } from "@/content/locales";
import { PHONE_SERVICE_ID } from "@/content/services";
import { POLICY_TITLES } from "@/lib/policy";
import { fill, tileViews, totals } from "@/lib/view";
import motion from "./motion.module.css";

interface SectionProps {
  copy: LandingCopy;
  locale: Locale;
}

function Header({ copy, locale }: SectionProps) {
  const links = [
    { href: "#overview", label: copy.nav.overview },
    { href: "#reminders", label: copy.nav.reminders },
    { href: "#capture", label: copy.nav.capture },
    { href: "#privacy", label: copy.nav.privacy },
  ];
  const link =
    "flex h-11 min-w-11 items-center justify-center rounded-lg px-2 text-[14px] sm:text-[15px] hover:text-ink";
  return (
    <header className="wrap flex h-16 items-center justify-between gap-1 lg:h-20">
      <p className="flex items-center gap-1.5 text-[18px] font-semibold sm:gap-2 sm:text-[20px]">
        <SubHubLogo className="size-7 text-brand" />
        SubHub
      </p>
      <nav aria-label={copy.nav.label} className="flex items-center sm:gap-3">
        <ul className="flex gap-3 text-ink-2 max-lg:hidden">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className={link}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <LanguageMenu locale={locale} page="home" label={copy.nav.language} />
        <a href="#download" className={`${link} -mr-2 font-semibold whitespace-nowrap`}>
          {copy.nav.download}
        </a>
      </nav>
    </header>
  );
}

function Hero({ copy, locale }: SectionProps) {
  // 영어는 글자가 넓어 한 단계 작게
  const size =
    locale === "en"
      ? "text-[min(34px,9vw)] leading-[1.24] sm:text-[44px] sm:leading-[54px] lg:text-[clamp(38px,3.8vw,54px)]"
      : "text-[38px] leading-[46px] sm:text-[48px] sm:leading-[58px] lg:text-[clamp(44px,4.45vw,64px)]";
  return (
    <section
      aria-labelledby="hero-title"
      className="wrap grid items-center gap-x-10 gap-y-8 pt-8 pb-14 lg:grid-cols-[580fr_660fr] lg:pt-10 lg:pb-15"
    >
      <div>
        <h1
          id="hero-title"
          className={`${motion.rise} ${size} font-bold tracking-[-0.015em] lg:leading-[1.19]`}
        >
          <Lines text={copy.hero.title} locale={locale} />
        </h1>
        <p
          className={`${motion.rise} mt-4 text-[17px] leading-[28px] text-ink-2 [--step:1] lg:mt-6 lg:text-[20px] lg:leading-[32px]`}
        >
          <Lines text={copy.hero.lead} locale={locale} only="wide" />
        </p>
        <div className={`${motion.rise} mt-6 [--step:2] lg:mt-9`}>
          <StoreButtons copy={copy.stores} />
        </div>
      </div>
      <HeroGrid tiles={tileViews(locale)} label={copy.hero.grid} />
    </section>
  );
}

/** 문구의 {자리}에 값을 굵게 넣음 */
const emphasize = (template: string, values: Record<string, string>) =>
  template.split(/\{(\w+)\}/).map((part, i) =>
    // 홀수 번째가 자리 이름
    i % 2 === 1 ? <strong key={part}>{values[part]}</strong> : part,
  );

function Overview({ copy, locale }: SectionProps) {
  const { overview } = copy;
  const total = totals(locale);
  const tiles = tileViews(locale);
  return (
    <section id="overview" aria-labelledby="overview-title" className="bg-surface py-18 lg:py-24">
      <div className="wrap grid items-center gap-9 md:grid-cols-[minmax(0,1fr)_340px] lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16 xl:pr-36">
        <div>
          <h2 id="overview-title" className="title-section">
            <Lines text={overview.title} locale={locale} />
          </h2>
          <p className="text-reading mt-5 text-ink-2 lg:mt-6">
            <Lines text={overview.body} locale={locale} only="wide" />
          </p>
          <dl className="mt-10 max-w-120 divide-y divide-separator max-md:hidden">
            {overview.rows.map((row) => (
              <div
                key={row.term}
                className="grid grid-cols-[100px_1fr] py-4 xl:grid-cols-[160px_1fr] text-[16px] leading-[22px]"
              >
                <dt className="font-semibold">{row.term}</dt>
                <dd className="text-ink-2">
                  {/* "D-day"가 붙임표에서 줄이 나뉘지 않게 */}
                  {row.detail.split(/(D-day)/).map((part) => (
                    <span key={part} className={part === "D-day" ? "whitespace-nowrap" : undefined}>
                      {part}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="mx-auto w-full max-w-88 lg:max-w-105">
          <PhoneHome
            tiles={tiles}
            finalId={PHONE_SERVICE_ID}
            copy={{
              label: overview.phone.label,
              heading: fill(overview.phone.heading, { count: total.count }),
              symbol: total.symbol,
              total: total.figure,
              summary: emphasize(overview.phone.summary, {
                amount: total.year,
                days: fill(overview.phone.days, { days: tiles[0].days }),
              }),
              tabs: overview.phone.tabs,
            }}
          />
        </div>
      </div>
    </section>
  );
}

function Reminders({ copy, locale }: SectionProps) {
  const { reminders } = copy;
  return (
    <section
      id="reminders"
      aria-labelledby="reminders-title"
      className="wrap grid items-center gap-x-10 gap-y-5 py-18 md:grid-cols-2 lg:grid-cols-[505fr_600fr] lg:gap-x-[clamp(48px,12vw,174px)] lg:py-27"
    >
      <div className="md:order-2">
        <h2 id="reminders-title" className="title-section">
          <Lines text={reminders.title} locale={locale} />
        </h2>
        <p className="text-reading mt-5 text-ink-2 lg:mt-6">
          <Lines text={reminders.body} locale={locale} only="wide" />
        </p>
      </div>
      <div className="mx-auto w-full max-w-[505px] space-y-4 lg:space-y-[22px]">
        <Calendar copy={reminders} locale={locale} />
        <div className="flex items-center justify-between rounded-panel bg-surface px-4 py-3.5 lg:rounded-circle lg:px-[22px] lg:py-5">
          <p className="text-[13px] leading-[18px] text-ink-2 lg:text-[18px] lg:leading-[26px]">
            <strong className="block text-[16px] leading-[22px] font-semibold text-ink lg:text-[22px] lg:leading-[31px]">
              {reminders.switchTitle}
            </strong>
            {reminders.switchDetail}
          </p>
          <span
            aria-hidden
            className="flex h-[30px] w-[50px] shrink-0 justify-end rounded-full bg-brand p-0.5 lg:h-[43px] lg:w-[71px] lg:p-[3px]"
          >
            <span className="aspect-square h-full rounded-full bg-white" />
          </span>
        </div>
      </div>
    </section>
  );
}

function Privacy({ copy, locale }: SectionProps) {
  const { privacy } = copy;
  const [before, after] = privacy.note.split("{policy}");
  return (
    <section
      id="privacy"
      aria-labelledby="privacy-title"
      className="bg-ink py-18 text-white [&_:focus-visible]:outline-white lg:py-32"
    >
      <div className="wrap">
        <h2 id="privacy-title" className="title-section">
          <Lines text={privacy.title} locale={locale} />
        </h2>
        <ul className="mt-9 grid gap-9 lg:mt-18 lg:grid-cols-3 lg:gap-12">
          {privacy.points.map((point) => (
            <li key={point.title}>
              <h3 className="text-[18px] leading-[24px] font-semibold lg:text-[22px] lg:leading-[28px]">
                {point.title}
              </h3>
              <p className="text-reading mt-2 text-inverse-ink-2 lg:mt-3">
                <Lines text={point.body} locale={locale} only="wide" />
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-9 text-[15px] leading-[22px] text-inverse-ink lg:mt-18">
          {before}
          <a
            href={PATHS.privacy[locale]}
            className="py-3.5 underline underline-offset-4 hover:text-white"
          >
            {privacy.policy}
          </a>
          {after}
        </p>
      </div>
    </section>
  );
}

function Download({ copy, locale }: SectionProps) {
  return (
    <section
      id="download"
      aria-labelledby="download-title"
      className="bg-brand py-18 text-on-brand lg:py-30"
    >
      <div className="wrap flex flex-wrap items-center justify-between gap-7">
        <h2 id="download-title" className="title-section">
          <Lines text={copy.download.title} locale={locale} />
        </h2>
        <StoreButtons onBrand copy={copy.stores} className="max-sm:w-full" />
      </div>
    </section>
  );
}

function Footer({ copy }: { copy: LandingCopy }) {
  return (
    <footer className="wrap flex flex-col gap-2 py-6 text-[15px] leading-[20px] text-ink-2 md:flex-row-reverse md:items-center md:justify-between md:py-9">
      <nav aria-label={copy.footer.label}>
        <ul className="flex flex-col md:flex-row md:gap-8">
          {LOCALES.map((l) => (
            <li key={l}>
              <a
                href={PATHS.privacy[l]}
                lang={l}
                hrefLang={l}
                title={LANGUAGE_NAMES[l]}
                className="flex h-11 items-center hover:text-ink hover:underline hover:underline-offset-4"
              >
                {POLICY_TITLES[l]}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <p className="max-md:py-3">© 2026 SubHub</p>
    </footer>
  );
}

export default function Landing({ locale }: { locale: Locale }) {
  const copy = LANDING[locale];
  return (
    <>
      <StructuredData locale={locale} />
      <a
        href="#main"
        className="sr-only rounded-panel bg-ink px-5 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-30"
      >
        {copy.skip}
      </a>
      <Header copy={copy} locale={locale} />
      <main id="main">
        <Hero copy={copy} locale={locale} />
        <Overview copy={copy} locale={locale} />
        <Reminders copy={copy} locale={locale} />
        <Capture copy={copy.capture} locale={locale} />
        <Spending copy={copy.analytics} locale={locale} />
        <Privacy copy={copy} locale={locale} />
        <Download copy={copy} locale={locale} />
      </main>
      <Footer copy={copy} />
    </>
  );
}
