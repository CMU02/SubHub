// 36×36 아이콘 타일: 구독 색 채움 + 20px lucide 글리프.
// 글리프 색은 타일 색으로 정함 (밝은 orange·green·teal·yellow → on-light-tile, 나머지 → 흰색)
import { View } from "react-native";
import { LayoutGrid } from "lucide-react-native";
import { getIconById } from "../Icons";
import { FALLBACK_TILE_COLOR, tileGlyphTone } from "../../domain/tileGlyph";
import { useTokenColors } from "./useTokenColors";

interface IconTileProps {
  color?: string;
  icon?: string;
}

export default function IconTile({ color, icon }: IconTileProps) {
  const tokens = useTokenColors();
  const tile = color || FALLBACK_TILE_COLOR;
  const glyph = tileGlyphTone(tile) === "onLightTile" ? tokens.onLightTile : tokens.onSub;
  const Glyph = getIconById(icon || "")?.Icon;
  return (
    // 구독 색은 사용자 데이터라 인라인 style로 칠함
    <View
      className="size-9 rounded-tile items-center justify-center"
      style={{ backgroundColor: tile }}
      importantForAccessibility="no-hide-descendants"
    >
      {Glyph ? <Glyph size={20} color={glyph} /> : <LayoutGrid size={20} color={glyph} />}
    </View>
  );
}
