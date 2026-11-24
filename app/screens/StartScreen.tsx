import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { useEffect, useState } from "react";
import styled from "styled-components";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColors } from "../context/ThemeProvider";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";
import SubHubLogo from "../components/SubHubLogo";
import { useTranslation } from "../hooks/useTranslation";

const FIRST_LAUNCH_KEY = "@subhub_first_launch";

const Container = styled(View)`
  flex: 1;
`;

const ContentWrapper = styled(View)`
  flex: 1;
  justify-content: space-between;
  padding: 32px;
`;

const LogoContainer = styled(View)`
  flex: 1;
  justify-content: center;
  align-items: center;
`;

const Title = styled(Text)`
  font-size: 36px;
  font-family: "Paperlogy-Bold";
  margin-top: 24px;
  margin-bottom: 8px;
`;

const Subtitle = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Regular";
  text-align: center;
`;

const BottomContainer = styled(View)`
  width: 100%;
  padding-bottom: 16px;
`;

const StartButton = styled(TouchableOpacity)`
  height: 52px;
  border-radius: 8px;
  justify-content: center;
  align-items: center;
`;

const StartButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
`;

export default function StartScreen() {
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const { t } = useTranslation();
  const [isChecking, setIsChecking] = useState(true);

  // 앱 실행 시 첫 실행 여부 확인
  useEffect(() => {
    const checkFirstLaunch = async () => {
      try {
        const hasLaunched = await AsyncStorage.getItem(FIRST_LAUNCH_KEY);

        if (hasLaunched === "true") {
          // 이미 한 번 실행한 적이 있으면 바로 홈으로 이동
          navigation.replace("MainTabs");
        } else {
          // 첫 실행이면 시작 화면 표시
          setIsChecking(false);
        }
      } catch (error) {
        console.error("첫 실행 확인 오류:", error);
        setIsChecking(false);
      }
    };

    checkFirstLaunch();
  }, [navigation]);

  // 시작하기 버튼 처리 - 메인 화면으로 이동
  const handleStart = async () => {
    try {
      // 첫 실행 완료 표시
      await AsyncStorage.setItem(FIRST_LAUNCH_KEY, "true");
      navigation.replace("MainTabs");
    } catch (error) {
      console.error("첫 실행 저장 오류:", error);
      navigation.replace("MainTabs");
    }
  };

  // 로딩 중일 때 로딩 화면 표시
  if (isChecking) {
    return (
      <Container style={{ backgroundColor: theme.bg }}>
        <ContentWrapper>
          <LogoContainer>
            <ActivityIndicator size="large" color={theme.primary} />
          </LogoContainer>
        </ContentWrapper>
      </Container>
    );
  }

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <ContentWrapper>
        <LogoContainer>
          <SubHubLogo size={120} />
          <Title style={{ color: theme.text }}>{t("common.appName")}</Title>
          <Subtitle style={{ color: theme.textSecondary }}>
            {t("start.subtitle")}
          </Subtitle>
        </LogoContainer>

        <BottomContainer>
          <StartButton
            style={{
              backgroundColor: theme.primary,
            }}
            onPress={handleStart}
          >
            <StartButtonText style={{ color: "#FFFFFF" }}>
              {t("start.startButton")}
            </StartButtonText>
          </StartButton>
        </BottomContainer>
      </ContentWrapper>
    </Container>
  );
}
