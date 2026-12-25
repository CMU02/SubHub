"use client";
// 언어 전환 메뉴. details를 써서 JS 없이도 열리고, JS가 있으면 Esc·바깥 클릭·포커스 이동으로 닫히고 화살표 키로 고름
import { Check, ChevronDown, Globe } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef } from "react";
import { LANGUAGE_NAMES, LOCALES, type Locale, PATHS, type Page } from "@/content/locales";

export default function LanguageMenu({
  locale,
  page,
  label,
}: {
  locale: Locale;
  page: Page;
  label: string;
}) {
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const closeOutside = (event: Event) => {
      const details = menu.current;
      if (details?.open && !details.contains(event.target as Node)) details.open = false;
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDetailsElement>) => {
    const details = event.currentTarget;
    if (event.key === "Escape" && details.open) {
      details.open = false;
      details.querySelector("summary")?.focus();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    details.open = true;
    const links = [...details.querySelectorAll("a")];
    const current = links.indexOf(document.activeElement as HTMLAnchorElement);
    const step = event.key === "ArrowDown" ? 1 : -1;
    const next = current < 0 && step < 0 ? links.length - 1 : current + step;
    links[(next + links.length) % links.length].focus();
  };

  return (
    <details ref={menu} className="group relative" onKeyDown={onKeyDown}>
      <summary className="flex h-11 cursor-pointer list-none items-center gap-1.5 rounded-xl bg-surface px-2.5 text-[14px] sm:px-3 sm:text-[15px] font-semibold select-none [&::-webkit-details-marker]:hidden">
        <Globe aria-hidden className="size-[18px] shrink-0 text-ink-2" />
        <span className="sr-only">{label}: </span>
        {/* 아주 좁은 화면에서는 지구본만 보임. 이름까지 두면 영어 페이지의 메뉴가 화면을 넘침 */}
        <span className="max-[359px]:sr-only">{LANGUAGE_NAMES[locale]}</span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-ink-2 max-[374px]:hidden group-open:rotate-180 motion-safe:transition-transform"
        />
      </summary>
      <ul className="absolute top-[calc(100%+8px)] right-0 z-20 min-w-44 rounded-panel border border-separator bg-surface p-1.5 shadow-[0_8px_24px_#0f172a1f]">
        {LOCALES.map((l) => (
          <li key={l}>
            {/* 언어마다 루트 레이아웃이 달라 페이지를 새로 받으므로 next/link를 쓰지 않음 */}
            <a
              href={PATHS[page][l]}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? "page" : undefined}
              className="flex h-11 items-center justify-between gap-6 rounded-[10px] px-3 text-[15px] hover:bg-background focus-visible:outline-offset-0 aria-[current=page]:font-semibold"
            >
              {LANGUAGE_NAMES[l]}
              {l === locale && <Check aria-hidden className="size-4 text-brand-ink" />}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
