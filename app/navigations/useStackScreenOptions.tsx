// 루트 스택과 탭 스택이 함께 쓰는 화면 옵션
// v2 화면은 모두 화면 안에 내비게이션 바(iOS 유리 NavBar / Android TopAppBar)를 직접 그리므로 OS 헤더는 끔
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { Platform } from "react-native";
import { useTheme } from "../context/ThemeProvider";

const BASE_OPTIONS: NativeStackNavigationOptions = {
  animation: "ios_from_right",
  headerShown: false,
};

// iOS 상태 표시줄 글자색은 expo-status-bar가 아니라 react-native-screens가 화면별로 정함.
// 지정하지 않으면 "auto"인데, 앱 안에서 테마를 바꿔도 다시 계산되지 않아 다른 화면으로 이동할 때까지
// 이전 색이 남음. 그래서 앱 테마(isDark)로 직접 지정함. Android는 App.tsx의 StatusBar가 담당
const LIGHT_THEME_OPTIONS: NativeStackNavigationOptions = {
  ...BASE_OPTIONS,
  statusBarStyle: "dark",
};
const DARK_THEME_OPTIONS: NativeStackNavigationOptions = {
  ...BASE_OPTIONS,
  statusBarStyle: "light",
};

export function useStackScreenOptions(): NativeStackNavigationOptions {
  const { isDark } = useTheme();
  if (Platform.OS !== "ios") return BASE_OPTIONS;
  return isDark ? DARK_THEME_OPTIONS : LIGHT_THEME_OPTIONS;
}
