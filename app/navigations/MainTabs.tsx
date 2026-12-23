// 하단 탭
// - iOS: 직접 그린 유리 탭(components/GlassTabBar.tsx). 추가 메뉴로 변하는 모양이라 OS 기본 탭 바로는 만들 수 없음
// - Android: OS 기본 M3 내비게이션 바
// 탭마다 자기 스택(TabStacks.tsx)을 가져, 탭에서 들어간 화면에서도 탭 바가 보임

import { type BottomTabBarProps, createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  createNativeBottomTabNavigator,
  type NativeBottomTabNavigationOptions,
} from "@react-navigation/bottom-tabs/unstable";
import { Platform } from "react-native";
import { useCSSVariable } from "uniwind";
import GlassTabBar from "../components/GlassTabBar";
import { useTranslation } from "../hooks/useTranslation";
import { AnalyticsStack, HomeStack, SettingsStack, UpcomingStack } from "./TabStacks";
import type { MainTabList } from "./types";

const AndroidTab = createNativeBottomTabNavigator<MainTabList>();
const IosTab = createBottomTabNavigator<MainTabList>();

// 개발 빌드에서 처음 열 탭을 바꿔 보는 확인용 값 (screens/upcoming-payments/devSample.ts). 릴리스에서는 항상 홈
export const INITIAL_TAB: keyof MainTabList =
  (__DEV__ ? require("../screens/upcoming-payments/devSample").DEV_INITIAL_TAB : null) ?? "Home";

// Material Symbols(Outlined) PNG. Android 기본 탭은 선택 상태에 다른 아이콘을 쓸 수 없어 한 가지 아이콘만 씀
type TabIcon = Exclude<
  NativeBottomTabNavigationOptions["tabBarIcon"],
  undefined | ((...args: never[]) => unknown)
>;
const icon = (source: number): TabIcon => ({ type: "image", source });

const ICONS = {
  Home: icon(require("../assets/images/tabs/home.png")),
  UpcomingPayments: icon(require("../assets/images/tabs/event_upcoming.png")),
  Analytics: icon(require("../assets/images/tabs/bar_chart.png")),
  Settings: icon(require("../assets/images/tabs/settings.png")),
};

const renderGlassTabBar = (props: BottomTabBarProps) => <GlassTabBar {...props} />;

function IosTabs() {
  return (
    <IosTab.Navigator
      initialRouteName={INITIAL_TAB}
      tabBar={renderGlassTabBar}
      screenOptions={{ headerShown: false }}
    >
      <IosTab.Screen name="Home" component={HomeStack} />
      <IosTab.Screen name="UpcomingPayments" component={UpcomingStack} />
      <IosTab.Screen name="Analytics" component={AnalyticsStack} />
      <IosTab.Screen name="Settings" component={SettingsStack} />
    </IosTab.Navigator>
  );
}

function AndroidTabs() {
  const { t } = useTranslation();
  const active = useCSSVariable("--color-brand-ink") as string;
  const inactive = useCSSVariable("--color-ink-2") as string;
  const indicator = useCSSVariable("--color-brand-container") as string;
  const navBar = useCSSVariable("--surface-secondary") as string;
  const labels = {
    Home: t("tabs.home"),
    UpcomingPayments: t("tabs.upcomingPayments"),
    Analytics: t("tabs.analytics"),
    Settings: t("tabs.settings"),
  };

  return (
    <AndroidTab.Navigator
      initialRouteName={INITIAL_TAB}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ICONS[route.name],
        tabBarActiveTintColor: active,
        tabBarInactiveTintColor: inactive,
        tabBarLabelStyle: { fontFamily: "Paperlogy-Medium", fontSize: 11 },
        // 선택 항목 뒤 알약(brand-container), 바 배경 surface-2, 그림자 없음
        tabBarActiveIndicatorColor: indicator,
        tabBarStyle: { backgroundColor: navBar },
        tabBarLabelVisibilityMode: "labeled",
      })}
    >
      <AndroidTab.Screen name="Home" component={HomeStack} options={{ tabBarLabel: labels.Home }} />
      <AndroidTab.Screen
        name="UpcomingPayments"
        component={UpcomingStack}
        options={{ tabBarLabel: labels.UpcomingPayments }}
      />
      <AndroidTab.Screen
        name="Analytics"
        component={AnalyticsStack}
        options={{ tabBarLabel: labels.Analytics }}
      />
      <AndroidTab.Screen
        name="Settings"
        component={SettingsStack}
        options={{ tabBarLabel: labels.Settings }}
      />
    </AndroidTab.Navigator>
  );
}

export default Platform.OS === "ios" ? IosTabs : AndroidTabs;
