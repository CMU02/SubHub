// 36×36 아이콘 타일: 구독 색 채움 + 20px lucide 글리프.
// 글리프 색은 타일 색으로 정함 (밝은 orange·green·teal·yellow → on-light-tile, 나머지 → 흰색)

import { LayoutGrid } from "lucide-react-native";
import { View } from "react-native";
import { FALLBACK_TILE_COLOR, tileGlyphTone } from "../domain/tileGlyph";
import { useTranslation } from "../hooks/useTranslation";
import { getIconById } from "./Icons";
import { useTokenColors } from "./useTokenColors";

interface IconTileProps {
  color?: string;
  icon?: string;
  /** xs: 분석 막대 아래 28 (글리프 16) / sm: 블록의 층 32 (글리프 18) / md: 목록 36 (글리프 20) / block: 펼친 블록 40 (글리프 22) / lg: 상세 블록 48 (글리프 26) */
  size?: "xs" | "sm" | "md" | "block" | "lg";
}

// Uniwind는 빌드 때 클래스를 읽으므로 크기별 클래스 문자열을 통째로 둠
const BOX = {
  xs: "size-7 rounded-thumb",
  sm: "size-8 rounded-tile",
  md: "size-9 rounded-tile",
  block: "size-10 rounded-tile",
  lg: "size-12 rounded-tile",
} as const;
const GLYPH = { xs: 16, sm: 18, md: 20, block: 22, lg: 26 } as const;

export default function IconTile({ color, icon, size = "md" }: IconTileProps) {
  const tokens = useTokenColors();
  const tile = color || FALLBACK_TILE_COLOR;
  const glyph = tileGlyphTone(tile) === "onLightTile" ? tokens.onLightTile : tokens.onSub;
  const Glyph = getIconById(icon || "")?.Icon;
  return (
    // 구독 색은 사용자 데이터라 인라인 style로 칠함
    <View
      className={`${BOX[size]} items-center justify-center`}
      style={{ backgroundColor: tile }}
      importantForAccessibility="no-hide-descendants"
    >
      {Glyph ? (
        <Glyph size={GLYPH[size]} color={glyph} />
      ) : (
        <LayoutGrid size={GLYPH[size]} color={glyph} />
      )}
    </View>
  );
}

/** 아이콘 이름 (접근성 문장·보조 줄용, 언어별). 모르는 id는 영어 이름 또는 id 그대로 */
export function useIconName(): (id: string) => string {
  const { t } = useTranslation();
  return (id: string) => {
    const key = `design.iconNames.${id}`;
    const name = t(key);
    return name && name !== key ? name : (getIconById(id)?.name ?? id);
  };
}
