// 하단 탭: OS 기본 탭 바 (iOS 26 Liquid Glass / Android M3 내비게이션 바)
// 탭마다 자기 스택(TabStacks.tsx)을 가져, 탭에서 들어간 화면에서도 탭 바가 보임
import { Platform } from "react-native";
import {
  createNativeBottomTabNavigator,
  type NativeBottomTabNavigationOptions,
} from "@react-navigation/bottom-tabs/unstable";
import { useCSSVariable } from "uniwind";
import { useTranslation } from "../hooks/useTranslation";
import { AnalyticsStack, HomeStack, SettingsStack, UpcomingStack } from "./TabStacks";
import type { MainTabList } from "./types";
import { useMarkTabBarChange } from "./tabEchoGuard";

const Tab = createNativeBottomTabNavigator<MainTabList>();

// 개발 빌드에서 처음 열 탭을 바꿔 보는 확인용 값 (screens/upcoming-payments/devSample.ts). 릴리스에서는 항상 홈
export const INITIAL_TAB: keyof MainTabList =
  (__DEV__ ? require("../screens/upcoming-payments/devSample").DEV_INITIAL_TAB : null) ?? "Home";

// iOS는 SF Symbols, Android는 Material Symbols(Outlined) PNG
// Android 기본 탭은 선택 상태에 다른 아이콘을 쓸 수 없어 한 가지 아이콘만 씀
type TabIcon = Exclude<
  NativeBottomTabNavigationOptions["tabBarIcon"],
  undefined | ((...args: never[]) => unknown)
>;
type SFSymbolName = Extract<TabIcon, { type: "sfSymbol" }>["name"];

const icon = (sfSymbol: SFSymbolName, image: number): TabIcon =>
  Platform.OS === "ios"
    ? { type: "sfSymbol", name: sfSymbol }
    : { type: "image", source: image };

const ICONS = {
  Home: icon("house", require("../assets/images/tabs/home.png")),
  UpcomingPayments: icon(
    "calendar.badge.clock",
    require("../assets/images/tabs/event_upcoming.png"),
  ),
  Analytics: icon("chart.bar", require("../assets/images/tabs/bar_chart.png")),
  Settings: icon("gearshape", require("../assets/images/tabs/settings.png")),
};

export default function MainTabs() {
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
  // Android: 탭 바 색·글자가 바뀌면(다크 모드·언어) OS 탭 바가 되울림을 보내므로 시각을 남김 (tabEchoGuard.ts)
  useMarkTabBarChange([active, inactive, indicator, navBar, ...Object.values(labels)]);

  return (
    <Tab.Navigator
      initialRouteName={INITIAL_TAB}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ICONS[route.name],
        tabBarActiveTintColor: active,
        tabBarInactiveTintColor: inactive,
        tabBarLabelStyle: { fontFamily: "Paperlogy-Medium", fontSize: 11 },
        // Android: 선택 항목 뒤 알약(brand-container), 바 배경 surface-2, 그림자 없음
        tabBarActiveIndicatorColor: indicator,
        tabBarStyle: Platform.OS === "android" ? { backgroundColor: navBar } : undefined,
        tabBarLabelVisibilityMode: "labeled",
      })}
    >
      <Tab.Screen name="Home" component={HomeStack} options={{ tabBarLabel: labels.Home }} />
      <Tab.Screen
        name="UpcomingPayments"
        component={UpcomingStack}
        options={{ tabBarLabel: labels.UpcomingPayments }}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsStack}
        options={{ tabBarLabel: labels.Analytics }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsStack}
        options={{ tabBarLabel: labels.Settings }}
      />
    </Tab.Navigator>
  );
}
