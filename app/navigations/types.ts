// 내비게이션 구조와 파라미터 타입
// 루트 스택
// ├─ MainTabs (OS 기본 하단 탭) ─ 탭마다 자기 스택을 가짐. 탭에서 들어간 화면은 그 탭 스택에 쌓여 탭 바가 계속 보임
// │   ├─ Home             : HomeRoot → SubscriptionDetail → IconSelection
// │   ├─ UpcomingPayments : UpcomingRoot → SubscriptionDetail → IconSelection
// │   ├─ Analytics        : AnalyticsRoot → SubscriptionDetail → IconSelection
// │   └─ Settings         : SettingsRoot → PrivacyPolicy
// ├─ CameraCapture : 탭 바를 가리는 전체 화면
// └─ AddSubscription : 구독 추가 흐름 (iOS 시트 / Android 전체 화면). 안에 자기 스택을 가짐
//     AddForm → IconSelection (시트 안에서 밀어 넣음)
//     entry가 "preset"이면 PresetList(인기 서비스 목록)부터: PresetList → AddForm → IconSelection

import type { NativeBottomTabNavigationProp } from "@react-navigation/bottom-tabs/unstable";
import type {
  CompositeNavigationProp,
  NavigatorScreenParams,
  ParamListBase,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

export type SubscriptionDetailParams = {
  subscriptionId: string;
  /** 아이콘 선택 화면에서 돌아올 때 고른 아이콘 */
  selectedIconId?: string;
  /** 열자마자 수정 상태로 (홈의 꾹 누르기 메뉴) */
  edit?: boolean;
};

export type IconSelectionParams = {
  selectedIconId: string;
  /** 위쪽 미리보기 타일에 쓸 구독 이름·색 */
  serviceName?: string;
  color?: string;
};

/** 구독 추가 폼 파라미터. 사진 촬영(CameraCapture)이 읽은 값을 넘김 */
export type AddSubscriptionParams = {
  serviceName?: string;
  price?: number | string;
  currency?: string;
  category?: string;
  parsedTexts?: string[];
  selectedIconId?: string;
  fromAICapture?: boolean; // AI 촬영에서 왔는지 여부
  /** 인기 서비스 목록에서 고른 색 (구독 색 10가지 중 하나) */
  color?: string;
  /** 인기 서비스 목록에서 고른 아이콘 id */
  icon?: string;
  /** 인기 서비스 목록 확인 시트에서 고른 매월 결제일, 또는 사진에서 읽은 결제일(일) */
  paymentDate?: string;
  /** 사진에서 읽은 결제 주기 (monthly·yearly·weekly) */
  billingCycle?: string;
  /** 사진에서 읽은 결제 요일 (0=일 … 6=토). 주기와 상관없이 결제일과 함께 넘어옴 */
  paymentWeekday?: number;
  /** 결제일·요일을 사진에서 읽었는지 ("AI로 채움" 표시) */
  paymentDateFromPhoto?: boolean;
  /** 인기 서비스 목록에서 채운 폼인지 ("목록에서 채움" 표시) */
  fromPreset?: boolean;
  /** 어느 진입점에서 열었는지 */
  entry?: "preset";
};

/** 구독 추가 흐름 안의 스택 (iOS 시트 안에서 아이콘 선택을 밀어 넣기 위해 따로 둠) */
export type AddFlowStackList = {
  /** 인기 서비스 목록 (entry: "preset"으로 열었을 때의 첫 화면) */
  PresetList: undefined;
  AddForm: AddSubscriptionParams;
  IconSelection: IconSelectionParams;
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
  AddSubscription: AddSubscriptionParams;
};

/** 루트 스택 화면의 navigation */
export type RootStackNavigationProp<Name extends keyof RootStackList = keyof RootStackList> =
  NativeStackNavigationProp<RootStackList, Name>;

/** 구독 추가 흐름 안 화면의 navigation (자기 스택 → 루트 스택) */
export type AddFlowNavigationProp<Name extends keyof AddFlowStackList = keyof AddFlowStackList> =
  CompositeNavigationProp<
    NativeStackNavigationProp<AddFlowStackList, Name>,
    RootStackNavigationProp
  >;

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
