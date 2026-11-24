// 탭 화면 머리 (DESIGN.md Layout → Tab screens): iOS는 큰 제목, Android는 M3 small top app bar,
// 그 아래 요약 줄(Callout ink-2, 금액만 Callout Strong ink).
// 요약 줄은 스크린 리더가 한 문장으로 읽음 ("이번 달 남은 결제 12,290원, 2건")
import { Platform, Text, View } from "react-native";
import type { TemplatePart } from "../../utils/templateParts";
import TopAppBar from "./TopAppBar";

const IS_ANDROID = Platform.OS === "android";

interface TabHeaderProps {
  title: string;
  /** 요약 줄 조각. param이 있는 조각은 강조 */
  summary?: TemplatePart[];
  summaryA11y?: string;
  onLongPressTitle?: () => void;
}

export default function TabHeader({
  title,
  summary,
  summaryA11y,
  onLongPressTitle,
}: TabHeaderProps) {
  return (
    <View>
      {IS_ANDROID ? (
        <TopAppBar title={title} onLongPressTitle={onLongPressTitle} />
      ) : (
        // 빈 44pt 내비게이션 바 아래에 Large Title 34
        <View className="pt-11 px-4">
          <Text
            className="type-large-title text-ink"
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.2}
            accessibilityRole="header"
            onLongPress={onLongPressTitle}
          >
            {title}
          </Text>
        </View>
      )}
      {summary ? (
        // Android는 앱 바 아래쪽에 붙여 올림 (Figma: 앱 바 64 안쪽까지 요약 줄이 올라옴)
        <Text
          className="type-callout text-ink-2 px-4 ios:mt-2.5 android:-mt-3"
          maxFontSizeMultiplier={1.5}
          accessible
          accessibilityLabel={summaryA11y}
        >
          {summary.map((part, i) =>
            part.param ? (
              <Text key={i} className="type-callout-strong text-ink">
                {part.text}
              </Text>
            ) : (
              part.text
            ),
          )}
        </Text>
      ) : null}
    </View>
  );
}
