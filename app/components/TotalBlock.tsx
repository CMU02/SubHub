// 합계 블록 (DESIGN.md "Total Block"): 통화 표시 ₩·$·¥(Title ink-3) + 합계(Display 52 ink),
// 아래 요약 줄(Callout ink-2, 숫자만 Callout Strong ink), 필요하면 환율 안내(Footnote ink-3).
// 스크린 리더는 블록 전체를 한 문장으로 읽음 ("11월 구독료 81,680원, 구독 6개")
import { Text, View } from "react-native";
import type { TemplatePart } from "../utils/templateParts";

interface TotalBlockProps {
  /** "81,680" (₩ 없이) */
  figure: string;
  currencyMark?: string;
  /** 요약 줄 조각. param이 있는 조각은 강조 */
  summary: TemplatePart[];
  fxNote?: string;
  /** 홈에서는 상단 줄이 이름을 대신하므로 보통 생략. 매월이 아닌 구독이 합계에 있으면 "월 환산" */
  label?: string;
  accessibilityLabel: string;
}

export default function TotalBlock({
  figure,
  currencyMark = "₩",
  summary,
  fxNote,
  label,
  accessibilityLabel,
}: TotalBlockProps) {
  return (
    <View className="px-5 pt-1 pb-5" accessible accessibilityLabel={accessibilityLabel}>
      {label ? <Text className="type-callout text-ink-2">{label}</Text> : null}
      <View className="flex-row items-baseline">
        <Text className="type-title text-ink-3 pr-0.5" maxFontSizeMultiplier={1.2}>
          {currencyMark}
        </Text>
        <Text
          className="type-display figure-edge text-ink shrink"
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.2}
        >
          {figure}
        </Text>
      </View>
      <Text className="type-callout text-ink-2 mt-1.5" maxFontSizeMultiplier={1.5}>
        {summary.map((part, i) =>
          part.param ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: 번역 문구를 나눈 조각이라 순서가 고정
            <Text key={i} className="type-callout-strong text-ink">
              {part.text}
            </Text>
          ) : (
            part.text
          ),
        )}
      </Text>
      {fxNote ? (
        <Text className="type-footnote text-ink-3 mt-1" maxFontSizeMultiplier={1.5}>
          {fxNote}
        </Text>
      ) : null}
    </View>
  );
}
