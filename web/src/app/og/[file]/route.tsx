// 공유 이미지(1200×630). 빌드할 때 언어별 PNG로 만들어짐: /og/ko.png, /og/en.png, /og/ja.png
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { boardColor } from "@subhub/shared";
import { ImageResponse } from "next/og";
import { createElement } from "react";
import { LANDING } from "@/content/landing";
import { LOCALES } from "@/content/locales";
import type { ServiceIcon } from "@/content/services";
import { glyphNodes } from "@/lib/glyphNodes";
import { tileViews } from "@/lib/view";

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => LOCALES.map((locale) => ({ file: `${locale}.png` }));

/** 아이콘 판. 한 줄에 세 칸, 모서리와 글리프는 앱과 같은 비율 (타일 64에 22, 32) */
const TILE = 156;
const CELL = 184;
const GLYPH = TILE / 2;

function Glyph({ icon }: { icon: ServiceIcon }) {
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: 이미지로 구워지는 그림
    <svg
      width={GLYPH}
      height={GLYPH}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyphNodes(icon).map(([tag, { key, ...attributes }]) =>
        createElement(tag, { key, ...attributes }),
      )}
    </svg>
  );
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const locale = LOCALES.find((l) => file === `${l}.png`);
  if (!locale) return new Response(null, { status: 404 });

  const font = await readFile(join(process.cwd(), "../app/assets/fonts/Paperlogy-7Bold.ttf"));

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "space-between",
        padding: 60,
        background: "#f3f5f7",
        color: "#0f172a",
        fontFamily: "Paperlogy",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 28, width: 500 }}>
        <div style={{ display: "flex", color: "#0b7a61", fontSize: 34 }}>SubHub</div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: locale === "en" ? 48 : 58,
            lineHeight: 1.25,
            letterSpacing: "-0.015em",
          }}
        >
          {LANDING[locale].shareTitle.split("\n").map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", width: CELL * 3, rowGap: 34 }}>
        {tileViews(locale).map((tile) => {
          const color = boardColor(tile.color);
          return (
            <div
              key={tile.id}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                width: CELL,
                fontSize: 20,
                lineHeight: 1.3,
              }}
            >
              <div
                style={{
                  display: "flex",
                  position: "relative",
                  alignItems: "center",
                  justifyContent: "center",
                  width: TILE,
                  height: TILE,
                  marginBottom: 10,
                  borderRadius: TILE * 0.344,
                  background: color.background,
                  color: color.text === "dark" ? "#062b25" : "#ffffff",
                }}
              >
                <Glyph icon={tile.icon} />
                {tile.soon ? (
                  // border로 그리면 바깥에 짙은 실선이 비쳐, 바탕색 알약 위에 겹침
                  <div
                    style={{
                      display: "flex",
                      position: "absolute",
                      top: -16,
                      right: -14,
                      padding: 4,
                      borderRadius: 99,
                      background: "#f3f5f7",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        padding: "3px 12px",
                        borderRadius: 99,
                        background: "#1e2835",
                        color: "#e8eef5",
                        fontSize: 24,
                      }}
                    >
                      {tile.dday}
                    </div>
                  </div>
                ) : null}
              </div>
              <div style={{ display: "flex", whiteSpace: "nowrap" }}>{tile.name}</div>
              <div style={{ display: "flex", color: "#4d5b6e" }}>{tile.amount}</div>
            </div>
          );
        })}
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [{ name: "Paperlogy", data: font, weight: 700, style: "normal" }],
    },
  );
}
