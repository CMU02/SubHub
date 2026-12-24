// 값이 바뀌면 자릿수마다 굴러가는 숫자 ("7,890" → "12,290"). 숫자 아닌 글자(쉼표·점)는 그대로 둠
// - 자리는 오른쪽부터 셈: 자릿수가 늘어도 일의 자리는 일의 자리끼리 굴러감
// - 보기용이라 스크린 리더에는 숨김. 읽을 문장은 부모가 accessibilityLabel로 줌
// - 동작 줄이기에서는 바로 바뀜
import { useEffect } from "react";
import { PixelRatio, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { EASE, MOTION } from "../constants/motion";
import { useReduceMotion } from "../hooks/useReduceMotion";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
const MAX_FONT_SCALE = 1.2;

interface RollingFigureProps {
  /** 통화 기호를 뺀 숫자 ("81,680", "56.33") */
  value: string;
  /** 타입 유틸리티와 색 ("type-large-title text-ink") */
  className: string;
  /** 타입 유틸리티의 줄 높이(pt) */
  lineHeight: number;
}

export default function RollingFigure({ value, className, lineHeight }: RollingFigureProps) {
  const rowHeight = Math.ceil(lineHeight * Math.min(PixelRatio.getFontScale(), MAX_FONT_SCALE));
  const chars = [...value];
  return (
    <View
      className="flex-row"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {chars.map((char, i) => {
        const place = chars.length - i;
        const digit = DIGITS.indexOf(char as (typeof DIGITS)[number]);
        return digit >= 0 ? (
          <Digit key={place} digit={digit} className={className} rowHeight={rowHeight} />
        ) : (
          <Text key={place} className={className} maxFontSizeMultiplier={MAX_FONT_SCALE}>
            {char}
          </Text>
        );
      })}
    </View>
  );
}

function Digit({
  digit,
  className,
  rowHeight,
}: {
  digit: number;
  className: string;
  rowHeight: number;
}) {
  const reduceMotion = useReduceMotion();
  const position = useSharedValue(digit);
  useEffect(() => {
    position.set(withTiming(digit, { duration: reduceMotion ? 0 : MOTION.block, easing: EASE }));
  }, [digit, position, reduceMotion]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -position.get() * rowHeight }],
  }));
  return (
    <View className="overflow-hidden" style={{ height: rowHeight }}>
      <Animated.View style={style}>
        {DIGITS.map((d) => (
          <Text
            key={d}
            className={className}
            style={{ height: rowHeight, lineHeight: rowHeight }}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
          >
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}
