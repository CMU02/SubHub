// 탭 화면 머리 (DESIGN.md Layout → Tab screens): 큰 제목 (iOS 34, Android 28. 앱 바 없음),
// 그 아래 요약 줄(Callout ink-2, 금액만 Callout Strong ink).
// 요약 줄은 스크린 리더가 한 문장으로 읽음 ("이번 달 남은 결제 12,290원, 2건").
// 합계에 외화가 들어가면 그 아래 환율 안내(Footnote ink-3, 4 아래)
import { Text, View } from "react-native";
import type { TemplatePart } from "../utils/templateParts";

interface TabHeaderProps {
  title: string;
  /** 요약 줄 조각. param이 있는 조각은 강조 */
  summary?: TemplatePart[];
  summaryA11y?: string;
  /** 요약 줄 아래 환율 안내 ("환율 1,450원/$ 기준") */
  note?: string;
  onLongPressTitle?: () => void;
}

export default function TabHeader({
  title,
  summary,
  summaryA11y,
  note,
  onLongPressTitle,
}: TabHeaderProps) {
  return (
    <View className="px-5 ios:pt-1 android:pt-3">
      <Text
        className="ios:type-large-title android:type-title text-ink"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.2}
        accessibilityRole="header"
        onLongPress={onLongPressTitle}
      >
        {title}
      </Text>
      {summary ? (
        <Text
          className="type-callout text-ink-2 ios:mt-1 android:mt-2"
          maxFontSizeMultiplier={1.5}
          accessible
          accessibilityLabel={summaryA11y}
        >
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
      ) : null}
      {summary && note ? (
        <Text className="type-footnote text-ink-3 mt-1" maxFontSizeMultiplier={1.5}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}
