// 70% 울타리 (Figma v2/Analytics/CumulativeFence): 누적 비율이 처음 70%에 닿은 행 다음에
// "여기까지 70%"(Caption Strong ink-2) + 1px ink-3 점선. 위쪽 행들(큰 지출)을 갈라 보여 줌
// 스크린 리더는 이 줄을 따로 읽음 ("여기까지 누적 70퍼센트")
import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Line } from "react-native-svg";
import { useTokenColors } from "./useTokenColors";

interface CumulativeFenceProps {
  label: string;
  accessibilityLabel: string;
}

export default function CumulativeFence({ label, accessibilityLabel }: CumulativeFenceProps) {
  const { ink3 } = useTokenColors();
  const [width, setWidth] = useState(0);
  return (
    <View
      className="mx-4 py-2 flex-row items-center gap-2"
      accessible
      accessibilityLabel={accessibilityLabel}
    >
      <Text className="type-caption-strong text-ink-2" maxFontSizeMultiplier={1.5}>
        {label}
      </Text>
      <View className="flex-1 h-px" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={1}>
            <Line
              x1={0}
              y1={0.5}
              x2={width}
              y2={0.5}
              stroke={ink3}
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          </Svg>
        ) : null}
      </View>
    </View>
  );
}
