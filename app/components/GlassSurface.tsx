// iOS 유리 면 (DESIGN.md "Liquid Glass"). iOS 26 이상은 시스템 Liquid Glass, 그 전은 불투명한 surface + 1px 테두리.
// 투명도 줄이기(손쉬운 사용)는 시스템 유리가 알아서 따름
// 부모보다 opacity를 낮추면 유리가 그려지지 않으므로, 나타나고 사라지는 효과는 유리 위 내용에만 줌
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../context/ThemeProvider";
import { useTokenColors } from "./useTokenColors";

export const HAS_LIQUID_GLASS = isLiquidGlassAvailable();

interface GlassSurfaceProps {
  radius: number;
  /** 주 행동(추가 버튼)은 민트를 입힘 */
  tone?: "plain" | "brand";
}

export default function GlassSurface({ radius, tone = "plain" }: GlassSurfaceProps) {
  const { isDark } = useTheme();
  const { brand } = useTokenColors();
  if (!HAS_LIQUID_GLASS) {
    return (
      <View
        className={tone === "brand" ? "bg-brand" : "bg-surface-sheet border border-outline"}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
    );
  }
  return (
    <GlassView
      glassEffectStyle="regular"
      colorScheme={isDark ? "dark" : "light"}
      tintColor={tone === "brand" ? brand : undefined}
      isInteractive={tone === "brand"}
      style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
    />
  );
}
