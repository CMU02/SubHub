import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginScreen from "../screens/LoginScreen";
import SignUpScreen from "../screens/SignUpScreen";
import { useColors } from "../context/ThemeProvider";
import LeftButton from "../components/LeftButton";

export type AuthStackList = {
  Login: undefined;
  SignUp: undefined;
};

const Stack = createNativeStackNavigator<AuthStackList>();

const getHeader = (screenName: keyof AuthStackList) => {
  switch (screenName) {
    case "Login":
      return "로그인";
    case "SignUp":
      return "회원가입";
  }
};

export default function AuthStack() {
  const theme = useColors();

  return (
    <Stack.Navigator
      screenOptions={({ route }) => ({
        headerShown: true,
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
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{
          headerShown: false, // 로그인 화면은 헤더 없음
        }}
      />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
    </Stack.Navigator>
  );
}
