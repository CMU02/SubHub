import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useColors } from "../context/ThemeProvider";
import { useTranslation } from "../hooks/useTranslation";
import LeftButton from "../components/LeftButton";

import Start from "../screens/start";
import EmailSignIn from "../screens/email-signin";
import EmailSignUp from "../screens/email-signup";

export type AuthStackList = {
  Start: undefined;
  EmailSignIn: undefined;
  EmailSignUp: undefined;
};

const Stack = createNativeStackNavigator<AuthStackList>();

const AuthStack = () => {
  const theme = useColors();
  const { t } = useTranslation();

  return (
    <Stack.Navigator
      initialRouteName="Start"
      screenOptions={{
        headerShown: false,
        headerTitleStyle: {
          fontFamily: "Paperlogy-Medium",
          color: theme.text,
        },
        headerStyle: {
          backgroundColor: theme.bg,
        },
        headerLeft: () => <LeftButton />,
      }}
    >
      <Stack.Screen name="Start" component={Start} />
      <Stack.Screen
        name="EmailSignIn"
        component={EmailSignIn}
        options={{
          headerShown: true,
          headerTitle: t("auth.signIn"),
        }}
      />
      <Stack.Screen
        name="EmailSignUp"
        component={EmailSignUp}
        options={{
          headerShown: true,
          headerTitle: t("auth.signUp"),
        }}
      />
    </Stack.Navigator>
  );
};

export default AuthStack;
