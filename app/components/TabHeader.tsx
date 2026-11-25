// 탭 화면 머리 (DESIGN.md Layout → Tab screens): iOS는 큰 제목, Android는 M3 small top app bar,
// 그 아래 요약 줄(Callout ink-2, 금액만 Callout Strong ink).
// 요약 줄은 스크린 리더가 한 문장으로 읽음 ("이번 달 남은 결제 12,290원, 2건").
// 합계에 외화가 들어가면 그 아래 환율 안내(Footnote ink-3, 4 아래)
import { Platform, Text, View } from "react-native";
import type { TemplatePart } from "../utils/templateParts";
import TopAppBar from "./TopAppBar";

const IS_ANDROID = Platform.OS === "android";

interface TabHeaderProps {
  title: string;
  /** 요약 줄 조각. param이 있는 조각은 강조 */
  summary?: TemplatePart[];
  summaryA11y?: string;
  /** 요약 줄 아래 환율 안내 ("환율 1,450원/$ 기준") */
  note?: string;
  /** Android에서 요약 줄을 앱 바(64) 바로 아래에 둠 (Figma 분석). 기본은 앱 바 안쪽으로 12 올림 (Figma 결제 예정) */
  summaryBelowAppBar?: boolean;
  onLongPressTitle?: () => void;
}

export default function TabHeader({
  title,
  summary,
  summaryA11y,
  note,
  summaryBelowAppBar = false,
  onLongPressTitle,
}: TabHeaderProps) {
  return (
    <View>
      {IS_ANDROID ? (
        <TopAppBar title={title} onLongPressTitle={onLongPressTitle} />
      ) : (
        // 상태 표시줄 바로 아래 Large Title 34. 오른쪽 버튼이 없는 탭이라 빈 44pt 내비게이션 바 줄은 두지 않음
        // (두면 제목 위가 크게 비어 보임). 홈의 상단 줄과 같은 높이에서 시작
        <View className="pt-1 px-4">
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
          className={
            summaryBelowAppBar
              ? "type-callout text-ink-2 px-4 ios:mt-2.5 android:mt-0"
              : "type-callout text-ink-2 px-4 ios:mt-2.5 android:-mt-3"
          }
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
        <Text className="type-footnote text-ink-3 px-4 mt-1" maxFontSizeMultiplier={1.5}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}
