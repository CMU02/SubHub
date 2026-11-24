import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useCallback } from "react";
import styled from "styled-components";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { useColors } from "../../context/ThemeProvider";
import { MainStackList } from "../../navigations/MainStack";
import { Bell, Settings, BarChart3 } from "lucide-react-native";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "../../hooks/useTranslation";

const NICKNAME_KEY = "@subhub_nickname";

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
  const { t } = useTranslation();
  const [nickname, setNickname] = useState("");

  // 화면이 포커스될 때마다 닉네임 불러오기
  useFocusEffect(
    useCallback(() => {
      const loadNickname = async () => {
        try {
          const savedNickname = await AsyncStorage.getItem(NICKNAME_KEY);
          if (savedNickname) {
            setNickname(savedNickname);
          } else {
            setNickname(t("dashboard.defaultUser"));
          }
        } catch (error) {
          console.error("닉네임 불러오기 오류:", error);
          setNickname(t("dashboard.defaultUser"));
        }
      };

      loadNickname();
    }, [t]),
  );

  const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) return t("dashboard.greeting.morning");
    if (hour < 18) return t("dashboard.greeting.afternoon");

    return t("dashboard.greeting.evening");
  };

  const goToSettingScreen = () => {
    navigation.navigate("MainTabs", { screen: "Settings" });
  };

  const goToUpcomingPayments = () => {
    navigation.navigate("MainTabs", { screen: "UpcomingPayments" });
  };

  const goToAnalytics = () => {
    navigation.navigate("MainTabs", { screen: "Analytics" });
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
          <Username style={{ color: theme.text }}>{nickname}</Username>
        </GreetingSection>
        <Button onPress={goToAnalytics}>
          <BarChart3 size={24} color={theme.text} />
        </Button>
        <Button onPress={goToUpcomingPayments}>
          <Bell size={24} color={theme.text} />
        </Button>
        <Button onPress={goToSettingScreen}>
          <Settings size={24} color={theme.text} />
        </Button>
      </Content>
    </Container>
  );
}
