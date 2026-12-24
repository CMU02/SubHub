// 앱을 켠 뒤 "동작 줄이기"가 바뀌면 Reanimated의 기본값도 맞춤 (reduceMotion을 따로 주지 않은
// withTiming·withSpring과 FadeIn 같은 등장 효과가 따르는 값). 바뀌기 전에는 Reanimated가 시스템 값을 씀
import { ReducedMotionConfig, ReduceMotion } from "react-native-reanimated";
import { useReduceMotionChange } from "../hooks/useReduceMotion";

export default function ReduceMotionSync() {
  const changed = useReduceMotionChange();
  if (changed == null) return null;
  return <ReducedMotionConfig mode={changed ? ReduceMotion.Always : ReduceMotion.Never} />;
}
