// 루트 스택과 탭 스택이 함께 쓰는 화면 옵션
// v2 화면은 모두 화면 안에 내비게이션 바(iOS 유리 NavBar / Android TopAppBar)를 직접 그리므로 OS 헤더는 끔
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";

const SCREEN_OPTIONS: NativeStackNavigationOptions = {
  animation: "ios_from_right",
  headerShown: false,
};

export function useStackScreenOptions(): NativeStackNavigationOptions {
  return SCREEN_OPTIONS;
}
