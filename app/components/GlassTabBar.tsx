// iOS 하단 탭 (DESIGN.md Navigation → iOS Tab Bar)
// - 떠 있는 유리 알약에 탭 네 개, 오른쪽에 민트 유리 추가 버튼
// - 추가 버튼을 누르면 알약이 위로 자라 추가 메뉴로 변함: 탭 글자가 먼저 사라지고 메뉴가 늦게 나타남. +는 ×로 돌아감
// - 메뉴 바깥을 누르거나 ×, VoiceOver의 닫기 제스처로 닫힘
// - 동작 줄이기에서는 움직임 없이 바로 바뀜
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useIsFocused } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import {
  CalendarClock,
  Camera,
  ChartColumn,
  House,
  type LucideIcon,
  Pencil,
  Plus,
  Search,
  Settings,
} from "lucide-react-native";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EASE, MOTION } from "../constants/motion";
import { useAddSubscriptionFlow } from "../hooks/useAddSubscriptionFlow";
import { useMenuFocus } from "../hooks/useMenuFocus";
import { useReduceMotion } from "../hooks/useReduceMotion";
import { useTranslation } from "../hooks/useTranslation";
import { IOS_TAB_BAR_HEIGHT, iosTabBarBottom } from "../navigations/tabBarInset";
import type { MainTabList } from "../navigations/types";
import { countKey } from "../utils/countKey";
import AIPhotoLimitSheet from "./AIPhotoLimitSheet";
import GlassSurface from "./GlassSurface";
import { useTokenColors } from "./useTokenColors";

const RADIUS = IOS_TAB_BAR_HEIGHT / 2;
// 글자를 1.2배로 키워도(이 메뉴의 최대) 아래 안내가 잘리지 않는 높이
const MENU_HEIGHT = 160;
const PAD = 4;
// 중간에 살짝 좁아졌다 돌아오는 정도 (말랑한 느낌)
const SQUASH = 0.05;

const ICONS: Record<keyof MainTabList, LucideIcon> = {
  Home: House,
  UpcomingPayments: CalendarClock,
  Analytics: ChartColumn,
  Settings,
};
const LABELS: Record<keyof MainTabList, string> = {
  Home: "tabs.home",
  UpcomingPayments: "tabs.upcomingPayments",
  Analytics: "tabs.analytics",
  Settings: "tabs.settings",
};

export default function GlassTabBar({ state, navigation }: BottomTabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const { ink, brandInk, onBrand } = useTokenColors();
  const add = useAddSubscriptionFlow();
  const open = add.showAddMethodSheet;

  const progress = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    const duration = open ? MOTION.menuOpen : MOTION.menuClose;
    progress.set(withTiming(open ? 1 : 0, { duration: reduceMotion ? 0 : duration, easing: EASE }));
  }, [open, progress, reduceMotion]);

  const [pillWidth, setPillWidth] = useState(0);
  const tabWidth = Math.max(0, (pillWidth - PAD * 2) / state.routes.length);
  const position = useSharedValue(state.index);
  useEffect(() => {
    position.set(
      withTiming(state.index, { duration: reduceMotion ? 0 : MOTION.tab, easing: EASE }),
    );
  }, [state.index, position, reduceMotion]);

  const pillStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      height: interpolate(p, [0, 1], [IOS_TAB_BAR_HEIGHT, MENU_HEIGHT]),
      transform: [{ scaleX: 1 - SQUASH * Math.sin(Math.PI * p) }],
    };
  });
  const tabsStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.35], [1, 0], "clamp"),
  }));
  const menuStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.35, 1], [0, 1], "clamp"),
  }));
  const plusStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.get() * 45}deg` }],
  }));
  const bubbleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.get() * tabWidth }],
  }));

  // 알림·링크 등으로 탭이 바뀌면 메뉴를 닫음
  const { closeAddMethodSheet } = add;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 탭이 바뀔 때마다 실행
  useEffect(() => closeAddMethodSheet(), [state.index, closeAddMethodSheet]);

  // 열리면 첫 항목으로, 닫히면 추가 버튼으로 VoiceOver 초점을 옮김.
  // 항목을 골라 다른 화면이나 횟수 소진 시트가 떴으면 가려진 버튼으로 옮기지 않음
  const firstItemRef = useRef<ComponentRef<typeof View>>(null);
  const addButtonRef = useRef<ComponentRef<typeof View>>(null);
  useMenuFocus(open, firstItemRef, addButtonRef, useIsFocused() && !add.showLimitModal);

  const toggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (open) add.closeAddMethodSheet();
    else add.openAddMethodSheet();
  };
  const count = String(add.aiPhotoCount);
  const items: { key: string; Icon: LucideIcon; label: string; a11y: string; run: () => void }[] = [
    {
      key: "camera",
      Icon: Camera,
      label: t("addMethod.camera"),
      a11y: `${t("addMethod.camera")}, ${t("addMethod.remaining", { count })}`,
      run: add.chooseFromMenu(add.handleSelectCamera),
    },
    {
      key: "manual",
      Icon: Pencil,
      label: t("addMethod.manual"),
      a11y: t("addMethod.manual"),
      run: add.chooseFromMenu(add.handleSelectManual),
    },
    {
      key: "preset",
      Icon: Search,
      label: t("addMethod.menuPreset"),
      a11y: t("addMethod.preset"),
      run: add.chooseFromMenu(add.handleSelectPreset),
    },
  ];

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
      // VoiceOver의 모달 영역은 형제 뷰(탭 화면)만 가리므로 가장 바깥에 둠
      accessibilityViewIsModal={open}
      onAccessibilityEscape={open ? add.closeAddMethodSheet : undefined}
    >
      {open ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={add.closeAddMethodSheet}
          accessibilityElementsHidden
        />
      ) : null}

      <View
        pointerEvents="box-none"
        className="absolute left-5 right-5 flex-row items-end justify-center gap-2.5"
        style={{ bottom: iosTabBarBottom(insets.bottom) }}
      >
        <Animated.View
          className="flex-1 max-w-[380px]"
          style={pillStyle}
          onLayout={(e: LayoutChangeEvent) => setPillWidth(e.nativeEvent.layout.width)}
        >
          <GlassSurface radius={RADIUS} />
          <View className="flex-1 overflow-hidden" style={{ borderRadius: RADIUS }}>
            <Animated.View
              className="absolute bottom-0 left-0 right-0 flex-row p-1"
              style={[{ height: IOS_TAB_BAR_HEIGHT }, tabsStyle]}
              pointerEvents={open ? "none" : "auto"}
              accessibilityElementsHidden={open}
              accessibilityRole="tablist"
            >
              <Animated.View
                className="absolute top-1 bottom-1 left-1 rounded-full bg-glass-pill"
                style={[{ width: tabWidth }, bubbleStyle]}
              />
              {state.routes.map((route, i) => {
                const name = route.name as keyof MainTabList;
                const focused = state.index === i;
                const Icon = ICONS[name];
                const color = focused ? brandInk : ink;
                return (
                  <Pressable
                    key={route.key}
                    className="flex-1 items-center justify-center gap-1"
                    accessibilityRole="tab"
                    accessibilityState={{ selected: focused }}
                    accessibilityLabel={t(LABELS[name])}
                    onPress={() => {
                      const event = navigation.emit({
                        type: "tabPress",
                        target: route.key,
                        canPreventDefault: true,
                      });
                      if (!focused && !event.defaultPrevented) {
                        navigation.navigate(route.name, route.params);
                      }
                    }}
                    onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
                  >
                    <Icon size={22} strokeWidth={1.75} color={color} />
                    <Text
                      className="type-tab"
                      style={{ color }}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                      maxFontSizeMultiplier={1.2}
                    >
                      {t(LABELS[name])}
                    </Text>
                  </Pressable>
                );
              })}
            </Animated.View>

            <Animated.View
              className="absolute top-0 left-0 right-0 p-4"
              style={[{ height: MENU_HEIGHT }, menuStyle]}
              pointerEvents={open ? "auto" : "none"}
              accessibilityElementsHidden={!open}
            >
              <View className="flex-row gap-2">
                {items.map(({ key, Icon, label, a11y, run }) => {
                  const primary = key === "camera";
                  return (
                    <Pressable
                      key={key}
                      ref={primary ? firstItemRef : undefined}
                      className="flex-1 active:opacity-60"
                      accessibilityRole="button"
                      accessibilityLabel={a11y}
                      onPress={run}
                    >
                      <View
                        className={`h-18 rounded-circle items-center justify-center ${primary ? "bg-brand" : "bg-ink/8"}`}
                      >
                        <Icon size={24} strokeWidth={1.75} color={primary ? onBrand : ink} />
                      </View>
                      <Text
                        className="type-caption-strong text-ink text-center mt-1"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                        maxFontSizeMultiplier={1.2}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text
                className="type-caption text-ink-2 text-center mt-3"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                maxFontSizeMultiplier={1.2}
              >
                {t(countKey("addMethod.menuNote", add.aiPhotoCount), { count })}
              </Text>
            </Animated.View>
          </View>
        </Animated.View>

        <Pressable
          ref={addButtonRef}
          onPress={toggle}
          accessibilityRole="button"
          accessibilityLabel={open ? t("addMethod.menuClose") : t("home.add")}
          accessibilityState={{ expanded: open }}
          className="items-center justify-center"
          style={{ width: IOS_TAB_BAR_HEIGHT, height: IOS_TAB_BAR_HEIGHT }}
        >
          <GlassSurface radius={RADIUS} tone="brand" />
          <Animated.View style={plusStyle} pointerEvents="none">
            <Plus size={24} strokeWidth={2} color={onBrand} />
          </Animated.View>
        </Pressable>
      </View>

      <AIPhotoLimitSheet
        visible={add.showLimitModal}
        onClose={add.closeLimitModal}
        onClosed={add.onLimitSheetClosed}
        onWatchAd={add.watchAdAndNavigate}
        onManualInput={add.modalManualInput}
        isAdLoading={add.isAdLoading}
        canWatchAd={add.canWatchAd}
        nextResetDate={add.nextResetDate}
        refillCount={add.aiPhotoMaxCount}
      />
    </View>
  );
}
