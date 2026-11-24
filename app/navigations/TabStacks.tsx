// 탭마다 하나씩 있는 스택. 탭에서 들어간 화면(구독 상세·아이콘 선택·개인정보 처리방침)을 이 스택에 쌓아
// iOS 시스템 앱처럼 하단 탭 바가 계속 보이게 함
// - 같은 탭을 다시 누르면 첫 화면으로 돌아감: iOS는 OS가 직접(specialEffects.repeatedTabSelection.popToRoot),
//   Android는 탭 누름(tabPress)을 받은 네이티브 스택이 popToTop (되울림 막기는 tabEchoGuard.ts)
// - Android 뒤로 키는 지금 탭의 스택부터 꺼냄
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Home from "../screens/home";
import UpcomingPayments from "../screens/upcoming-payments";
import Analytics from "../screens/analytics";
import Settings from "../screens/settings";
import SubDetail from "../screens/sub-detail";
import IconSelection from "../screens/IconSelection";
import PrivacyPolicyScreen from "../screens/PrivacyPolicyScreen";
import { InTabProvider } from "./tabBarInset";
import { useTabEchoGuard } from "./tabEchoGuard";
import { useStackScreenOptions } from "./useStackScreenOptions";
import type {
  AnalyticsStackList,
  HomeStackList,
  SettingsStackList,
  UpcomingStackList,
} from "./types";

const HomeNav = createNativeStackNavigator<HomeStackList>();
const UpcomingNav = createNativeStackNavigator<UpcomingStackList>();
const AnalyticsNav = createNativeStackNavigator<AnalyticsStackList>();
const SettingsNav = createNativeStackNavigator<SettingsStackList>();

// v2 상세는 화면 안에 iOS 유리 내비게이션 바 / Android 앱 바를 직접 그림. 아이콘 선택은 v1 기본 헤더
const SHOW_HEADER = { headerShown: true };

export function HomeStack() {
  const screenOptions = useStackScreenOptions();
  const router = useTabEchoGuard<HomeStackList>();
  return (
    <InTabProvider>
      <HomeNav.Navigator screenOptions={screenOptions} UNSTABLE_router={router}>
        <HomeNav.Screen name="HomeRoot" component={Home} />
        <HomeNav.Screen name="SubscriptionDetail" component={SubDetail} />
        <HomeNav.Screen name="IconSelection" component={IconSelection} options={SHOW_HEADER} />
      </HomeNav.Navigator>
    </InTabProvider>
  );
}

export function UpcomingStack() {
  const screenOptions = useStackScreenOptions();
  const router = useTabEchoGuard<UpcomingStackList>();
  return (
    <InTabProvider>
      <UpcomingNav.Navigator screenOptions={screenOptions} UNSTABLE_router={router}>
        <UpcomingNav.Screen name="UpcomingRoot" component={UpcomingPayments} />
        <UpcomingNav.Screen name="SubscriptionDetail" component={SubDetail} />
        <UpcomingNav.Screen name="IconSelection" component={IconSelection} options={SHOW_HEADER} />
      </UpcomingNav.Navigator>
    </InTabProvider>
  );
}

export function AnalyticsStack() {
  const screenOptions = useStackScreenOptions();
  const router = useTabEchoGuard<AnalyticsStackList>();
  return (
    <InTabProvider>
      <AnalyticsNav.Navigator screenOptions={screenOptions} UNSTABLE_router={router}>
        <AnalyticsNav.Screen name="AnalyticsRoot" component={Analytics} />
        <AnalyticsNav.Screen name="SubscriptionDetail" component={SubDetail} />
        <AnalyticsNav.Screen name="IconSelection" component={IconSelection} options={SHOW_HEADER} />
      </AnalyticsNav.Navigator>
    </InTabProvider>
  );
}

export function SettingsStack() {
  const screenOptions = useStackScreenOptions();
  const router = useTabEchoGuard<SettingsStackList>();
  return (
    <InTabProvider>
      <SettingsNav.Navigator screenOptions={screenOptions} UNSTABLE_router={router}>
        <SettingsNav.Screen name="SettingsRoot" component={Settings} />
        <SettingsNav.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} options={SHOW_HEADER} />
      </SettingsNav.Navigator>
    </InTabProvider>
  );
}
