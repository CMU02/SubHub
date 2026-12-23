// 하단 탭 바 여백: 두 플랫폼 모두 탭 화면이 탭 바 아래까지 그려지므로, 스크롤 끝에 탭 바만큼 비워야 내용이 가리지 않음
// (DESIGN.md Platform frames)
// - iOS: 떠 있는 탭 바·홈 인디케이터를 비켜 120
// - Android: M3 내비게이션 바(80) + 제스처 영역(insets.bottom) + 화면별 여유
import { createContext, type ReactNode, useContext } from "react";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const IOS_TAB_BAR_PADDING = 120;
export const ANDROID_NAV_BAR = 80;

/** iOS 유리 탭(components/GlassTabBar.tsx) 높이와 화면 아래에서 떨어진 거리 */
export const IOS_TAB_BAR_HEIGHT = 62;
export const iosTabBarBottom = (safeBottom: number): number => Math.max(safeBottom - 14, 16);

const IS_ANDROID = Platform.OS === "android";

// 탭 스택 안에서 그려지는 화면인지 (아이콘 선택처럼 탭 안·밖 둘 다에서 쓰는 화면이 여백을 고름)
const InTabContext = createContext(false);

export function InTabProvider({ children }: { children: ReactNode }) {
  return <InTabContext.Provider value>{children}</InTabContext.Provider>;
}

/**
 * 스크롤 내용 아래 여백.
 * 탭 안이면 탭 바를 비키고(iOS 120, Android 내비게이션 바 + 제스처 영역 + extra), 탭 밖이면 제스처 영역 + extra
 */
export function useBottomContentPadding(extra: number): number {
  const insets = useSafeAreaInsets();
  const inTab = useContext(InTabContext);
  if (!inTab) return insets.bottom + extra;
  return IS_ANDROID ? insets.bottom + ANDROID_NAV_BAR + extra : IOS_TAB_BAR_PADDING;
}

// iOS 시트(구독 추가 흐름) 안에서 그려지는 화면인지. 시트는 상태 표시줄 아래에서 시작하므로 위 여백이 필요 없음
const InSheetContext = createContext(false);

export function InSheetProvider({ children }: { children: ReactNode }) {
  return <InSheetContext.Provider value={!IS_ANDROID}>{children}</InSheetContext.Provider>;
}

/** 화면 위 여백: iOS 시트 안이면 0, 아니면 상태 표시줄 높이 */
export function useScreenTopInset(): number {
  const insets = useSafeAreaInsets();
  return useContext(InSheetContext) ? 0 : insets.top;
}

/** iOS 시트 안에서 그려지는지 (바탕을 sheet-grouped로, 머리를 시트 머리로) */
export function useInSheet(): boolean {
  return useContext(InSheetContext);
}
