import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Home from "../screens/Home";
import Settings from "../screens/Settings";
import { useColors } from "../context/ThemeProvider";
import LeftButton from "../components/LeftButton";
import ChooseSubscriptionSource from "../screens/ChooseSubscriptionSource";
import CameraCapture from "../screens/CameraCapture";
import AddSubscription from "../screens/AddSubscription";
import PrivacyPolicy from "../screens/PrivacyPolicy";
import TermsOfService from "../screens/TermsOfService";
import SubscriptionDetail from "../screens/SubscriptionDetail";
import PrivacyIntroScreen from "../screens/PrivacyIntroScreen";
import BulkReviewScreen from "../screens/BulkReviewScreen";
import { useTranslation } from "../hooks/useTranslation";

import { ParsedSubscription } from "../types/Subscription";

export type MainStackList = {
  Home: undefined;
  Settings: undefined;
  ChooseSubscriptionSource: undefined;
  CameraCapture: undefined;
  AddSubscription: {
    serviceName?: string;
    price?: number | string;
    currency?: string;
    parsedTexts?: string[];
  };
  SubscriptionDetail: {
    subscriptionId: string;
  };
  PrivacyPolicy: undefined;
  TermsOfService: undefined;
  PrivacyIntro: undefined;
  BulkReview: {
    subscriptions: ParsedSubscription[];
  };
};

const Stack = createNativeStackNavigator<MainStackList>();

export default function MainStack() {
  const theme = useColors();
  const { t } = useTranslation();

  const getHeader = (screenName: keyof MainStackList) => {
    switch (screenName) {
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
      case "PrivacyPolicy":
        return t("navigation.privacyPolicy");
      case "TermsOfService":
        return t("navigation.termsOfService");
      case "PrivacyIntro":
        return t("navigation.privacyIntro");
      case "BulkReview":
        return t("navigation.bulkReview");
    }
  };

  return (
    <Stack.Navigator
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
        name="PrivacyPolicy"
        component={PrivacyPolicy}
        options={{
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="TermsOfService"
        component={TermsOfService}
        options={{
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="SubscriptionDetail"
        component={SubscriptionDetail}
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
    </Stack.Navigator>
  );
}
