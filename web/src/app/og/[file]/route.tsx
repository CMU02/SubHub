// 공유 이미지(1200×630). 빌드할 때 언어별 PNG로 만들어짐: /og/ko.png, /og/en.png, /og/ja.png
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { boardColor, layoutBoard } from "@subhub/shared";
import { ImageResponse } from "next/og";
import { LANDING } from "@/content/landing";
import { LOCALES } from "@/content/locales";
import { pieceViews } from "@/lib/view";

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => LOCALES.map((locale) => ({ file: `${locale}.png` }));

const BOARD = { width: 560, height: 510, gap: 10 };

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const locale = LOCALES.find((l) => file === `${l}.png`);
  if (!locale) return new Response(null, { status: 404 });

  const pieces = pieceViews(locale);
  const places = layoutBoard(pieces, { ...BOARD, minShare: 0.05, minWidth: 110, minHeight: 84 });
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
      <div style={{ display: "flex", position: "relative", ...BOARD }}>
        {pieces.map((piece, i) => {
          const color = boardColor(piece.color);
          const { x, y, width, height } = places[i];
          return (
            <div
              key={piece.id}
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                position: "absolute",
                left: x,
                top: y,
                width,
                height,
                padding: 16,
                borderRadius: 24,
                background: color.background,
                color: color.text === "dark" ? "#062b25" : "#ffffff",
                fontSize: width < 130 ? 22 : 28,
              }}
            >
              {piece.amount}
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
