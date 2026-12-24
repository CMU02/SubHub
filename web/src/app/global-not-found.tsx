// 없는 주소. 어느 언어로 왔는지 알 수 없어 세 언어로 안내함
import type { Metadata } from "next";
import SiteDocument from "@/components/SiteDocument";
import SubHubLogo from "@/components/SubHubLogo";
import { LOCALES, PATHS } from "@/content/locales";

export const metadata: Metadata = { title: "404 | SubHub" };

const MESSAGES = {
  ko: { text: "페이지를 찾을 수 없어요.", link: "처음으로 가기" },
  en: { text: "We couldn’t find this page.", link: "Go to the home page" },
  ja: { text: "ページが見つかりません", link: "トップへ戻る" },
};

export default function GlobalNotFound() {
  return (
    <SiteDocument locale="ko">
      <main className="wrap flex min-h-svh flex-col justify-center gap-8 py-16">
        <h1 className="flex items-center gap-2 text-[28px] font-bold">
          <SubHubLogo className="size-8 text-brand" />
          404
        </h1>
        <ul className="grid gap-5">
          {LOCALES.map((l) => (
            <li key={l} lang={l}>
              <p>{MESSAGES[l].text}</p>
              <a
                href={PATHS.home[l]}
                className="flex h-11 w-fit items-center font-semibold text-brand-ink underline underline-offset-4"
              >
                {MESSAGES[l].link}
              </a>
            </li>
          ))}
        </ul>
      </main>
    </SiteDocument>
  );
}
