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
      initialRouteName="MainTabs"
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
      <Stack.Screen
        name="SubscriptionDetail"
        component={SubDetail}
        options={{
          headerShown: true,
        }}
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
