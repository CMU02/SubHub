// "동작 줄이기" 설정. Reanimated의 useReducedMotion은 앱을 켤 때의 값만 돌려주므로,
// 앱을 켠 채 설정을 바꿔도 바로 따르도록 시스템 알림을 함께 들음
import { useSyncExternalStore } from "react";
import { AccessibilityInfo } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

/** 앱을 켠 뒤 바뀐 값. 바뀐 적이 없으면 null */
let changed: boolean | null = null;
const listeners = new Set<() => void>();

// 앱이 떠 있는 동안 계속 들음 (숫자 자릿수처럼 쓰는 곳이 많아 구독은 하나만 둠)
AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
  changed = enabled;
  for (const listener of listeners) listener();
});

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getChanged = () => changed;

/** 앱을 켠 뒤 바뀐 값만. 바뀐 적이 없으면 null */
export const useReduceMotionChange = () => useSyncExternalStore(subscribe, getChanged);

export function useReduceMotion(): boolean {
  const atLaunch = useReducedMotion();
  return useReduceMotionChange() ?? atLaunch;
}
