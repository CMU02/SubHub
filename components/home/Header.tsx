import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";
import { useColors } from "../../context/ThemeProvider";
import { useAuth } from "../../context/AuthProvider";
import { MainStackList } from "../../navigations/MainStack";
import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "../../hooks/useTranslation";

const Container = styled(View)`
  padding-left: 16px;
  padding-right: 16px;
  padding-bottom: 16px;
`;
const Content = styled(View)`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
`;
const GreetingSection = styled(View)`
  flex: 1;
`;
const Greeting = styled(Text)`
  font-size: 14px;
  margin-bottom: 4px;
  font-family: "Paperlogy-Regular";
`;
const Username = styled(Text)`
  font-size: 24px;
  font-family: "Paperlogy-Bold";
`;
const Button = styled(TouchableOpacity)`
  width: 44px;
  height: 44px;
  border-radius: 22px;
  align-items: center;
  justify-content: center;
`;

export default function Header() {
  const theme = useColors();
  const { top } = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const { user } = useAuth();
  const { t } = useTranslation();

  const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) return t("dashboard.greeting.morning");
    if (hour < 18) return t("dashboard.greeting.afternoon");

    return t("dashboard.greeting.evening");
  };

  // 사용자 이름 추출 (이메일에서 @ 앞부분 또는 user_metadata의 name 사용)
  const getUserDisplayName = () => {
    if (!user) return t("dashboard.defaultUser");

    // Google 로그인의 경우 user_metadata에 full_name이 있을 수 있음
    if (user.user_metadata?.full_name) {
      return user.user_metadata.full_name;
    }

    // 이메일에서 @ 앞부분 추출
    if (user.email) {
      const emailName = user.email.split("@")[0];
      return emailName;
    }

    return t("dashboard.defaultUser");
  };

  const goToSettingScreen = () => {
    navigation.navigate("Settings");
  };

  return (
    <Container
      style={{
        paddingTop: top,
        backgroundColor: theme.bg,
      }}
    >
      <Content>
        <GreetingSection>
          <Greeting style={{ color: theme.textSecondary }}>
            {getGreeting()}
          </Greeting>
          <Username style={{ color: theme.text }}>
            {getUserDisplayName()}
          </Username>
        </GreetingSection>
        <Button onPress={goToSettingScreen}>
          <Ionicons name="settings-outline" size={24} color={theme.text} />
        </Button>
      </Content>
    </Container>
  );
}
