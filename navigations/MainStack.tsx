import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Home from "../screens/Home";
import NotificationList from "../screens/NotificationList";
import Settings from "../screens/Settings";
import { useColors } from "../context/ThemeProvider";
import LeftButton from "../components/LeftButton";
import ChooseSubscriptionSource from "../screens/ChooseSubscriptionSource";
import { RouteProp } from "@react-navigation/native";
import CameraCapture from "../screens/CameraCapture";
import AddSubscription from "../screens/AddSubscription";

export type MainStackList = {
  Home: undefined;
  NotificationList: undefined;
  Settings: undefined;
  ChooseSubscriptionSource: undefined;
  CameraCapture: undefined;
  AddSubscription: {
    serviceName?: string;
    price?: number | string;
    currency?: string;
    parsedTexts?: string[];
  };
};

const Stack = createNativeStackNavigator<MainStackList>();

const getHeader = (screenName: keyof MainStackList) => {
  switch (screenName) {
    case "Home":
      return "메인";
    case "ChooseSubscriptionSource":
      return "구독 추가 방식";
    case "NotificationList":
      return "알림 목록";
    case "Settings":
      return "설정";
    case "AddSubscription":
      return "구독 추가";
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
        name="NotificationList"
        component={NotificationList}
        options={{
          headerShown: true,
        }}
      />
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
    </Stack.Navigator>
  );
}
