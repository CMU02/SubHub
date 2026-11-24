// 내비게이션 구조와 파라미터 타입
// 루트 스택
// ├─ MainTabs (OS 기본 하단 탭) ─ 탭마다 자기 스택을 가짐. 탭에서 들어간 화면은 그 탭 스택에 쌓여 탭 바가 계속 보임
// │   ├─ Home             : HomeRoot → SubscriptionDetail → IconSelection
// │   ├─ UpcomingPayments : UpcomingRoot → SubscriptionDetail → IconSelection
// │   ├─ Analytics        : AnalyticsRoot → SubscriptionDetail → IconSelection
// │   └─ Settings         : SettingsRoot → PrivacyPolicy
// ├─ CameraCapture, AddSubscription : 탭 바를 가리는 전체 화면 작업 흐름
// └─ IconSelection : 구독 추가 화면에서 열 때 (탭 밖)
import type {
  CompositeNavigationProp,
  NavigatorScreenParams,
  ParamListBase,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { NativeBottomTabNavigationProp } from "@react-navigation/bottom-tabs/unstable";

export type SubscriptionDetailParams = {
  subscriptionId: string;
  /** 아이콘 선택 화면에서 돌아올 때 고른 아이콘 */
  selectedIconId?: string;
};

export type IconSelectionParams = {
  selectedIconId: string;
};

/** 구독 상세를 여는 탭(홈·결제 예정·분석) 스택이 함께 가진 화면 */
export type DetailStackList = {
  SubscriptionDetail: SubscriptionDetailParams;
  IconSelection: IconSelectionParams;
};

// 탭 스택의 첫 화면 이름은 탭 이름과 달라야 함 (같으면 React Navigation이 중첩 이름 중복 경고)
export type HomeStackList = { HomeRoot: undefined } & DetailStackList;
export type UpcomingStackList = { UpcomingRoot: undefined } & DetailStackList;
export type AnalyticsStackList = { AnalyticsRoot: undefined } & DetailStackList;
export type SettingsStackList = {
  SettingsRoot: undefined;
  PrivacyPolicy: undefined;
};

export type MainTabList = {
  Home: NavigatorScreenParams<HomeStackList> | undefined;
  UpcomingPayments: NavigatorScreenParams<UpcomingStackList> | undefined;
  Analytics: NavigatorScreenParams<AnalyticsStackList> | undefined;
  Settings: NavigatorScreenParams<SettingsStackList> | undefined;
};

export type RootStackList = {
  MainTabs: NavigatorScreenParams<MainTabList> | undefined;
  CameraCapture: undefined;
  AddSubscription: {
    serviceName?: string;
    price?: number | string;
    currency?: string;
    category?: string;
    parsedTexts?: string[];
    selectedIconId?: string;
    fromAICapture?: boolean; // AI 촬영에서 왔는지 여부
  };
  IconSelection: IconSelectionParams;
};

/** 루트 스택 화면의 navigation */
export type RootStackNavigationProp<Name extends keyof RootStackList = keyof RootStackList> =
  NativeStackNavigationProp<RootStackList, Name>;

/**
 * 탭 스택 안 화면의 navigation.
 * navigate는 자기 스택 → 탭 → 루트 스택 순으로 찾아 올라가므로 세 단계의 화면 이름을 모두 쓸 수 있음
 */
export type TabStackNavigationProp<
  List extends ParamListBase,
  Name extends keyof List & string = keyof List & string,
> = CompositeNavigationProp<
  NativeStackNavigationProp<List, Name>,
  CompositeNavigationProp<NativeBottomTabNavigationProp<MainTabList>, RootStackNavigationProp>
>;
