// 36×36 아이콘 타일: 구독 색 채움 + 20px lucide 글리프.
// 글리프 색은 타일 색으로 정함 (밝은 orange·green·teal·yellow → on-light-tile, 나머지 → 흰색)
import { View } from "react-native";
import { LayoutGrid } from "lucide-react-native";
import { getIconById } from "../Icons";
import { FALLBACK_TILE_COLOR, tileGlyphTone } from "../../domain/tileGlyph";
import { useTokenColors } from "./useTokenColors";
import { useTranslation } from "../../hooks/useTranslation";

interface IconTileProps {
  color?: string;
  icon?: string;
  /** md: 목록 36 (글리프 20) / lg: 상세 머리 카드 64 (글리프 36) */
  size?: "md" | "lg";
}

// Uniwind는 빌드 때 클래스를 읽으므로 크기별 클래스 문자열을 통째로 둠
const BOX = { md: "size-9 rounded-tile", lg: "size-16 rounded-panel" } as const;
const GLYPH = { md: 20, lg: 36 } as const;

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
