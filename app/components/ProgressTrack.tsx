// 6pt 진행 막대 (DESIGN.md "Motion"). 값이 바뀌면 이전 위치에서 새 위치로 움직임. 동작 줄이기에서는 바로 바뀜
// - fill은 부모가 가짐: 막대가 다시 그려져도(상세의 보기 ↔ 수정) 마지막 위치에서 이어짐
// - 보기용이라 스크린 리더에는 숨김. 읽을 문장은 부모가 줌
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { EASE, MOTION } from "../constants/motion";
import { useReduceMotion } from "../hooks/useReduceMotion";

interface ProgressTrackProps {
  /** 0~100 */
  percent: number;
  /** 지금 그려진 위치 (0~100) */
  fill: SharedValue<number>;
  /** 막대 색 ("bg-brand") */
  fillClassName: string;
  /** 바탕 색 ("bg-control-fill") */
  trackClassName: string;
  /** 화면이 들어오는 동안 기다렸다 움직임 (ms) */
  delay?: number;
}

export default function ProgressTrack({
  percent,
  fill,
  fillClassName,
  trackClassName,
  delay = 0,
}: ProgressTrackProps) {
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    fill.set(
      reduceMotion
        ? percent
        : withDelay(delay, withTiming(percent, { duration: MOTION.block, easing: EASE })),
    );
  }, [percent, fill, reduceMotion, delay]);
  const style = useAnimatedStyle(() => ({ width: `${fill.get()}%` }));
  return (
    <View
      className={`h-1.5 rounded-full overflow-hidden ${trackClassName}`}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Animated.View className={`h-full rounded-full ${fillClassName}`} style={style} />
    </View>
  );
}
