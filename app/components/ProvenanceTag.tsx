// 출처 표시 (DESIGN.md Inputs → Provenance): Caption Strong, brand-ink.
// - ai: 사진(OCR)이 채운 칸. sparkles 아이콘 + "AI로 채움"
// - preset: 인기 서비스 목록에서 채운 칸. 아이콘 없이 "목록에서 채움"
// 채운 칸 아래(Android) 또는 라벨 아래(iOS)에 붙임. 사용자가 그 칸을 고치면 사라짐

import { Sparkles } from "lucide-react-native";
import { Text, View } from "react-native";
import { useTokenColors } from "./useTokenColors";

interface ProvenanceTagProps {
  label: string;
  /** 화면 읽기 프로그램이 읽을 문장 ("사진에서 AI로 채운 값이에요"). 없으면 label */
  accessibilityLabel?: string;
  /** 어디서 채웠는지. preset이면 sparkles를 그리지 않음 (기본 ai) */
  kind?: "ai" | "preset";
}

export default function ProvenanceTag({
  label,
  accessibilityLabel,
  kind = "ai",
}: ProvenanceTagProps) {
  const { brandInk } = useTokenColors();
  return (
    <View
      className="flex-row items-center gap-1"
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? label}
    >
      {kind === "ai" ? <Sparkles size={13} strokeWidth={2.25} color={brandInk} /> : null}
      {/* Android는 영문+한글이 섞인 짧은 글자의 끝 글자를 줄바꿈으로 떨어뜨리는 경우가 있어 한 줄·단순 줄바꿈으로 고정 */}
      <Text
        className="type-caption-strong text-brand-ink"
        maxFontSizeMultiplier={1.4}
        numberOfLines={1}
        textBreakStrategy="simple"
      >
        {label}
      </Text>
    </View>
  );
}
