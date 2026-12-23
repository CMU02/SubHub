// 아이콘 타일 글리프 색 (DESIGN.md "Tile Glyph"): 타일 색이 밝으면 짙은 글리프, 어두우면 흰 글리프.
// 모드(라이트·다크)와 무관하고 타일 색에만 따름. 사용자가 직접 고른 임의의 색에도 같은 기준을 씀

export type TileGlyphTone = "onSub" | "onLightTile";

/** 구독 색이 없을 때 쓰는 sub-gray */
export const FALLBACK_TILE_COLOR = "#8E8E93";

/** sRGB 상대 휘도 (WCAG) */
export const relativeLuminance = (hex: string): number | null => {
  const m = /^#?([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(hex.trim());
  if (!m) return null;
  const n = Number.parseInt(m[1], 16);
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
};

// 노선 색 10개 중 orange(0.43)·green(0.42)·teal(0.44)·yellow(0.80)만 넘고,
// red·pink·gray(0.25~0.28)·blue·indigo·purple은 넘지 않는 경계
const LIGHT_TILE_LUMINANCE = 0.35;

export const tileGlyphTone = (color: string | undefined): TileGlyphTone => {
  const lum = relativeLuminance(color ?? FALLBACK_TILE_COLOR);
  return lum != null && lum > LIGHT_TILE_LUMINANCE ? "onLightTile" : "onSub";
};
