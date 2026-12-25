// 언어마다 따로 있는 루트 레이아웃이 함께 쓰는 문서 틀. html lang을 언어에 맞춤
import type { ReactNode } from "react";
import { preload } from "react-dom";
import type { Locale } from "@/content/locales";
import { FONT_PRELOADS } from "@/lib/fontFiles";
import "@/app/globals.css";

export default function SiteDocument({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  for (const href of FONT_PRELOADS[locale]) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
