import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LeftButton from "../components/LeftButton";
import { useColors } from "../context/ThemeProvider";
import { useTranslation } from "../hooks/useTranslation";
import AddSubscription from "../screens/add-subscription";
import CameraCapture from "../screens/CameraCapture";
import IconSelection from "../screens/IconSelection";
import PrivacyPolicyScreen from "../screens/PrivacyPolicyScreen";
import { NavigatorScreenParams } from "@react-navigation/native";
import MainTabs, { MainTabList } from "./MainTabs";
import SubDetail from "../screens/sub-detail";

export type MainStackList = {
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
  SubscriptionDetail: {
    subscriptionId: string;
    selectedIconId?: string;
  };
  IconSelection: {
    selectedIconId: string;
  };
  PrivacyPolicy: undefined;
};

const Stack = createNativeStackNavigator<MainStackList>();

// 개발 빌드에서 앱을 켤 때 상세 샘플을 바로 여는 확인용 값 (screens/sub-detail/devSample.ts). 릴리스에서는 항상 탭에서 시작
const devDetail: typeof import("../screens/sub-detail/devSample") | null = __DEV__
  ? require("../screens/sub-detail/devSample")
  : null;
const DEV_DETAIL_ID: string | null = devDetail?.DEV_DETAIL_AT_LAUNCH
  ? devDetail.devSampleId(devDetail.DEV_DETAIL_AT_LAUNCH.sample)
  : null;

export default function MainStack() {
  const theme = useColors();
  const { t } = useTranslation();

  const getHeader = (screenName: keyof MainStackList) => {
    switch (screenName) {
      case "AddSubscription":
        return t("navigation.addSubscription");
      case "SubscriptionDetail":
        return t("navigation.subscriptionDetail");
      case "IconSelection":
        return t("design.selectIconTitle");
      case "PrivacyPolicy":
        return t("navigation.privacyPolicy");
    }
  };

  return (
    <Stack.Navigator
      initialRouteName={DEV_DETAIL_ID ? "SubscriptionDetail" : "MainTabs"}
      screenOptions={({ route }) => ({
        animation: "ios_from_right",
        headerShown: false,
        headerTitle: getHeader(route.name),
        headerTitleStyle: {
          fontFamily: "Paperlogy-Medium",
          color: theme.text,
        },
        headerStyle: {
          backgroundColor: theme.bg,
        },
        headerLeft: () => <LeftButton />,
      })}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="CameraCapture" component={CameraCapture} />
      <Stack.Screen
        name="AddSubscription"
        component={AddSubscription}
        options={{
          headerShown: true,
        }}
      />
      {/* v2 상세는 화면 안에 iOS 유리 내비게이션 바 / Android 앱 바를 직접 그림 */}
      <Stack.Screen
        name="SubscriptionDetail"
        component={SubDetail}
        initialParams={DEV_DETAIL_ID ? { subscriptionId: DEV_DETAIL_ID } : undefined}
      />
      <Stack.Screen
        name="IconSelection"
        component={IconSelection}
        options={{
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="PrivacyPolicy"
        component={PrivacyPolicyScreen}
        options={{
          headerShown: true,
        }}
      />
    </Stack.Navigator>
  );
}
