// Android 탭 바 되울림 막기
// react-native-screens 4.18 Android 탭은 OS 탭 바를 다시 그릴 때마다(탭 전환, 색·글자 같은 탭 바 속성 변경)
// 고른 항목을 다시 설정(setSelectedItemId)하면서 선택 이벤트를 한 번 더 보냄.
// 그러면 지금 탭에 '같은 탭 다시 누름'이 와서 네이티브 스택이 첫 화면까지 꺼내 버림
// (다른 탭에 다녀오거나 다크 모드·언어를 바꾸면 열어 둔 상세가 사라짐).
// → 탭이 포커스를 얻은 직후, 또는 탭 바 속성이 바뀐 직후 잠깐 동안 오는 popToTop만 무시.
//   머문 뒤 같은 탭을 다시 누르면 그대로 첫 화면으로 감. iOS는 이런 되울림이 없어 쓰지 않음
import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import {
  useNavigation,
  type NavigationAction,
  type ParamListBase,
  type Router,
  type StackNavigationState,
} from "@react-navigation/native";

const ECHO_WINDOW_MS = 1000;
const IS_ANDROID = Platform.OS === "android";

// 탭 바 속성(색·글자)이 마지막으로 바뀐 시각. 모든 탭 스택이 함께 봄
let tabBarChangedAt = 0;

/** 탭 바 속성이 바뀔 때 시각을 남김 (MainTabs에서 탭 바에 넘기는 값들을 deps로 줌) */
export function useMarkTabBarChange(deps: readonly unknown[]): void {
  useEffect(() => {
    tabBarChangedAt = Date.now();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

type StackRouterOverride<List extends ParamListBase> = <Action extends NavigationAction>(
  original: Router<StackNavigationState<List>, Action>,
) => Partial<Router<StackNavigationState<List>, Action>>;

/** 탭 스택에 넘길 라우터 덮어쓰기 (Android만). 되울림으로 온 popToTop을 무시함 */
export function useTabEchoGuard<List extends ParamListBase>(): StackRouterOverride<List> | undefined {
  // 이 스택을 품은 탭 화면의 navigation (탭 포커스 시각을 기록)
  const tabNavigation = useNavigation();
  const focusedAt = useRef(Date.now());
  useEffect(
    () =>
      tabNavigation.addListener("focus", () => {
        focusedAt.current = Date.now();
      }),
    [tabNavigation],
  );
  // 라우터는 처음 한 번만 만들어지므로 ref·모듈 값으로 최신 시각을 읽음
  const router = useRef<StackRouterOverride<List>>((original) => ({
    getStateForAction(state, action, options) {
      const lastChange = Math.max(focusedAt.current, tabBarChangedAt);
      if (action.type === "POP_TO_TOP" && Date.now() - lastChange < ECHO_WINDOW_MS) {
        return state;
      }
      return original.getStateForAction(state, action, options);
    },
  })).current;
  return IS_ANDROID ? router : undefined;
}
