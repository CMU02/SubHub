import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LeftButton from "../components/LeftButton";
import { useColors } from "../context/ThemeProvider";
import { useTranslation } from "../hooks/useTranslation";
import AddSubscription from "../screens/AddSubscription";
import BulkReviewScreen from "../screens/BulkReviewScreen";
import CameraCapture from "../screens/CameraCapture";
import ChooseSubscriptionSource from "../screens/ChooseSubscriptionSource";
import IconSelection from "../screens/IconSelection";
import PrivacyIntroScreen from "../screens/PrivacyIntroScreen";
import PrivacyPolicyScreen from "../screens/PrivacyPolicyScreen";
import StartScreen from "../screens/StartScreen";

import Home from "../screens/home";
import Settings from "../screens/settings";
import { ParsedSubscription } from "../types/Subscription";
import SubDetail from "../screens/sub-detail";

export type MainStackList = {
  Start: undefined;
  Home: undefined;
  Settings: undefined;
  ChooseSubscriptionSource: undefined;
  CameraCapture: undefined;
  AddSubscription: {
    serviceName?: string;
    price?: number | string;
    currency?: string;
    parsedTexts?: string[];
    selectedIconId?: string;
  };
  SubscriptionDetail: {
    subscriptionId: string;
    selectedIconId?: string;
  };
  PrivacyIntro: undefined;
  BulkReview: {
    subscriptions: ParsedSubscription[];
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
      case "Start":
        return "";
      case "Home":
        return t("navigation.home");
      case "ChooseSubscriptionSource":
        return t("navigation.chooseSubscriptionSource");
      case "Settings":
        return t("navigation.settings");
      case "AddSubscription":
        return t("navigation.addSubscription");
      case "SubscriptionDetail":
        return t("navigation.subscriptionDetail");
      case "PrivacyIntro":
        return t("navigation.privacyIntro");
      case "BulkReview":
        return t("navigation.bulkReview");
      case "IconSelection":
        return t("design.selectIconTitle");
      case "PrivacyPolicy":
        return t("navigation.privacyPolicy");
    }
  };

  return (
    <Stack.Navigator
      initialRouteName="Start"
      screenOptions={({ route }) => ({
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
      <Stack.Screen name="Start" component={StartScreen} />
      <Stack.Screen name="Home" component={Home} />
      <Stack.Screen
        name="Settings"
        component={Settings}
        options={{
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="ChooseSubscriptionSource"
        component={ChooseSubscriptionSource}
        options={{
          headerShown: true,
        }}
      />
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
        name="PrivacyIntro"
        component={PrivacyIntroScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="BulkReview"
        component={BulkReviewScreen}
        options={{
          headerShown: false,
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
