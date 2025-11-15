import { useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import styled from "styled-components";
import { useColors, useTheme } from "../context/ThemeProvider";
import { useAuth } from "../context/AuthProvider";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";
import SubHubLogo from "../components/SubHubLogo";
import GoogleLogo from "../components/GoogleLogo";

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

const ErrorText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  text-align: center;
  margin-bottom: 16px;
`;

const GoogleButton = styled(TouchableOpacity)`
  height: 52px;
  border-radius: 8px;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  border-width: 1px;
`;

const GoogleIconContainer = styled(View)`
  width: 20px;
  height: 20px;
  margin-right: 12px;
`;

const GoogleButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Roboto-Medium";
  letter-spacing: 0.25px;
`;

const PolicyContainer = styled(View)`
  margin-top: 24px;
  align-items: center;
`;

const PolicyText = styled(Text)`
  font-size: 12px;
  font-family: "Paperlogy-Regular";
  text-align: center;
  line-height: 18px;
`;

const PolicyLink = styled(Text)`
  font-size: 12px;
  font-family: "Paperlogy-Medium";
  text-decoration: underline;
`;

export default function LoginScreen() {
  const theme = useColors();
  const { isDark } = useTheme();
  const { signInWithGoogle } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Google SSO 로그인 처리
  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);

    try {
      const response = await signInWithGoogle();

      if (!response.success) {
        setError(response.error || "Google 로그인에 실패했습니다");
      }
    } catch (err) {
      console.error("Google SSO 오류:", err);
      setError("Google 로그인 중 오류가 발생했습니다");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <ContentWrapper>
        <LogoContainer>
          <SubHubLogo size={120} />
          <Title style={{ color: theme.text }}>SubHub</Title>
          <Subtitle style={{ color: theme.textSecondary }}>
            구독 서비스를 한눈에 관리하세요
          </Subtitle>
        </LogoContainer>

        <BottomContainer>
          {error && (
            <ErrorText style={{ color: theme.error }}>{error}</ErrorText>
          )}

          <GoogleButton
            style={{
              backgroundColor: isDark ? "#1F1F1F" : "#FFFFFF",
              borderColor: isDark ? "#FFFFFF" : "#000000",
            }}
            onPress={handleGoogleSignIn}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={isDark ? "#FFFFFF" : "#000000"} />
            ) : (
              <>
                <GoogleIconContainer>
                  <GoogleLogo size={20} />
                </GoogleIconContainer>
                <GoogleButtonText
                  style={{ color: isDark ? "#FFFFFF" : "#000000" }}
                >
                  Google로 로그인
                </GoogleButtonText>
              </>
            )}
          </GoogleButton>

          <PolicyContainer>
            <PolicyText style={{ color: theme.textSecondary }}>
              로그인 시{" "}
              <PolicyLink
                style={{ color: theme.primary }}
                onPress={() => navigation.navigate("TermsOfService")}
              >
                이용약관
              </PolicyLink>
              {" 및 "}
              <PolicyLink
                style={{ color: theme.primary }}
                onPress={() => navigation.navigate("PrivacyPolicy")}
              >
                개인정보 처리방침
              </PolicyLink>
              에{"\n"}동의하는 것으로 간주됩니다.
            </PolicyText>
          </PolicyContainer>
        </BottomContainer>
      </ContentWrapper>
    </Container>
  );
}
