// 확인 알림 (DESIGN.md Overlays → Notice iOS / Snackbar Android). 앱 맨 위(App.tsx)에 한 번만 둠
// - iOS Notice: 글자 폭만큼의 캡슐(44 높이, 둥근 끝). surface-sheet 바탕 + 1px outline 테두리,
//   brand-ink circle-check 아이콘 + Body ink. 탭 바 위 12에 가운데 정렬
// - Android Snackbar: 좌우 16 여백의 48dp 막대, inverse-surface 바탕 + Body inverse-ink, chip(4) 모서리.
//   내비게이션 바 위 16. 행동 버튼 자리는 아직 없음
// - 그림자·유리 없음 (Flat Color Rule). 손가락 입력은 받지 않아 아래 화면을 막지 않음
// - 화면 읽기: iOS는 나타날 때 읽어 주고, Android는 live region으로 읽힘
// - 움직임: 아래에서 살짝 올라오며 나타나고 흐려지며 사라짐. 동작 줄이기가 켜져 있으면 흐려지기만 함
// HeroUI Toast는 자체 쌓기·밀어 닫기·위치 규칙을 가져 Figma 캡슐·막대와 맞추기 어려워 Reanimated로 그림

import { CircleCheck } from "lucide-react-native";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Platform, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { useTranslation } from "../hooks/useTranslation";
import { ANDROID_NAV_BAR } from "../navigations/tabBarInset";
import { type NoticeItem, showNotice, useNoticeStore } from "../stores/useNoticeStore";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";
const IOS_26 = Platform.OS === "ios" && parseInt(String(Platform.Version), 10) >= 26;

/** 화면에 머무는 시간 */
const DURATION_MS = 3500;
const ENTER = { duration: 240, easing: Easing.out(Easing.exp) };
const EXIT = { duration: 180, easing: Easing.in(Easing.quad) };
const RISE = 12;

/** Android Snackbar가 떠 있을 때 FAB를 올리는 거리 (막대 48 + 사이 16) */
export const SNACKBAR_LIFT = 48 + 16;

// 개발 빌드: 추가 완료 화면 확인용으로 켤 때 알림을 띄우고 사라지지 않게 고정 (screens/camera-capture/devSample.ts)
const DEV_PINNED: boolean = __DEV__
  ? require("../screens/camera-capture/devSample").DEV_NOTICE_PINNED
  : false;
const devLaunchNotice = (): boolean =>
  __DEV__ ? require("../screens/camera-capture/devSample").takeLaunchNotice() : false;

/** 탭 바 위쪽 끝에서 화면 아래까지 */
function useTabBarTop(): number {
  const insets = useSafeAreaInsets();
  if (IS_ANDROID) return insets.bottom + ANDROID_NAV_BAR;
  // iOS 26: 홈 인디케이터 위 8에 뜬 62 높이 유리 탭 바 / 그 전: 49 높이 탭 바
  return IOS_26 ? insets.bottom + 8 + 62 : insets.bottom + 49;
}

export default function NoticeHost() {
  const current = useNoticeStore((s) => s.current);
  const hide = useNoticeStore((s) => s.hide);
  const reduceMotion = useReducedMotion();
  const tabBarTop = useTabBarTop();
  const { brandInk } = useTokenColors();
  // 사라지는 동안에도 글자를 남겨 둠. 다 사라진 뒤 비워야 같은 문구도 Android가 다시 읽음
  const [shown, setShown] = useState<NoticeItem | null>(null);
  const progress = useSharedValue(0);
  const { t } = useTranslation();

  // biome-ignore lint/correctness/useExhaustiveDependencies: 켤 때 한 번만 띄우는 개발용 알림
  useEffect(() => {
    if (!devLaunchNotice()) return;
    const timer = setTimeout(() => showNotice(t("toast.subscriptionAdded")), 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (current) {
      setShown(current);
      progress.set(0);
      progress.set(withTiming(1, reduceMotion ? { duration: 160 } : ENTER));
      if (!IS_ANDROID) AccessibilityInfo.announceForAccessibility(current.message);
      if (DEV_PINNED) return;
      const timer = setTimeout(hide, DURATION_MS);
      return () => clearTimeout(timer);
    }
    progress.set(
      withTiming(0, reduceMotion ? { duration: 120 } : EXIT, (finished) => {
        if (finished) scheduleOnRN(setShown, null);
      }),
    );
  }, [current, hide, progress, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: reduceMotion ? 0 : (1 - progress.get()) * RISE }],
  }));

  const message = shown?.message ?? "";

  if (IS_ANDROID) {
    return (
      <View
        pointerEvents="none"
        className="absolute left-4 right-4"
        style={{ bottom: tabBarTop + 16 }}
        accessibilityLiveRegion="polite"
      >
        {shown ? (
          <Animated.View
            className="min-h-12 px-4 py-3 rounded-chip bg-inverse-surface justify-center"
            style={style}
          >
            <Text className="type-body text-inverse-ink" numberOfLines={2}>
              {message}
            </Text>
          </Animated.View>
        ) : null}
      </View>
    );
  }

  if (!shown) return null;
  return (
    <View
      pointerEvents="none"
      className="absolute left-0 right-0 items-center"
      style={{ bottom: tabBarTop + 12 }}
    >
      <Animated.View
        className="h-11 max-w-[90%] flex-row items-center gap-2 pl-[18px] pr-5 rounded-full bg-surface-sheet border border-outline"
        style={style}
        accessible
        accessibilityRole="alert"
        accessibilityLabel={message}
      >
        <CircleCheck size={20} strokeWidth={2} color={brandInk} />
        <Text className="type-body text-ink" numberOfLines={1}>
          {message}
        </Text>
      </Animated.View>
    </View>
  );
}
