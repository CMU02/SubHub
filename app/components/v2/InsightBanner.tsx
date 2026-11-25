// 한 줄 인사이트 (DESIGN.md "Insight banner"): insight-container 위 on-insight-container Callout Strong, panel 모서리.
// 행동이나 상태가 아닌 정보라 민트 채움(brand) 대신 insight-container를 씀
import { Text, View } from "react-native";

export default function InsightBanner({ text }: { text: string }) {
  return (
    <View className="px-4 py-3 rounded-panel bg-insight-container">
      <Text className="type-callout-strong text-on-insight-container" maxFontSizeMultiplier={1.5}>
        {text}
      </Text>
    </View>
  );
}
