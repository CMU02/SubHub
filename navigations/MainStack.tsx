import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Home from "../screens/Home";
import Settings from "../screens/Settings";
import { useColors } from "../context/ThemeProvider";
import LeftButton from "../components/LeftButton";
import ChooseSubscriptionSource from "../screens/ChooseSubscriptionSource";
import { RouteProp } from "@react-navigation/native";
import CameraCapture from "../screens/CameraCapture";
import AddSubscription from "../screens/AddSubscription";
import PrivacyPolicy from "../screens/PrivacyPolicy";
import TermsOfService from "../screens/TermsOfService";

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
  PrivacyPolicy: undefined;
  TermsOfService: undefined;
};

const Stack = createNativeStackNavigator<MainStackList>();

const getHeader = (screenName: keyof MainStackList) => {
  switch (screenName) {
    case "Home":
      return "메인";
    case "ChooseSubscriptionSource":
      return "구독 추가 방식";
    case "Settings":
      return "설정";
    case "AddSubscription":
      return "구독 추가";
    case "PrivacyPolicy":
      return "개인정보 처리방침";
    case "TermsOfService":
      return "이용약관";
  }
};

export default function MainStack() {
  const theme = useColors();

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
    </Stack.Navigator>
  );
}
