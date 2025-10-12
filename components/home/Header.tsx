import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import styled from "styled-components";
import { useColors } from "../../context/ThemeProvider";
import { MainStackList } from "../../navigations/MainStack";
import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";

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
  position: relative;
`;
const Badge = styled(View)`
  position: absolute;
  top: 7px;
  right: 8.5px;
  min-width: 15px;
  height: 15px;
  border-radius: 9px;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
`;
const BadgeText = styled(Text)`
  color: white;
  font-size: 10px;
  font-family: "Paperlogy-Bold";
`;

interface HeaderProps {
  notificationCount?: number;
}

export default function Header({ notificationCount = 1 }: HeaderProps) {
  const theme = useColors();
  const { top } = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();

  const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) return "좋은 아침이에요.";
    if (hour < 18) return "좋은 오후에요.";

    return "좋은 저녁이에요.";
  };

  const goToSettingScreen = () => {
    navigation.navigate("Settings");
  };
  const goToNotificationListScreen = () => {
    navigation.navigate("NotificationList");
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
          <Username style={{ color: theme.text }}>최현준님!</Username>
        </GreetingSection>
        <Button onPress={goToNotificationListScreen}>
          <Ionicons name="notifications-outline" size={24} color={theme.text} />
          {notificationCount > 0 && (
            <Badge style={{ backgroundColor: theme.error }}>
              <BadgeText>
                {notificationCount > 99 ? "99+" : notificationCount}
              </BadgeText>
            </Badge>
          )}
        </Button>
        <Button onPress={goToSettingScreen}>
          <Ionicons name="settings-outline" size={24} color={theme.text} />
        </Button>
      </Content>
    </Container>
  );
}
