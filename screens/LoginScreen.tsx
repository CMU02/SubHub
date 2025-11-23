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
import { useTranslation } from "../hooks/useTranslation";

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
  const { t } = useTranslation();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Google SSO 로그인 처리
  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);

    try {
      const response = await signInWithGoogle();

      if (!response.success) {
        setError(response.error || t("errors.auth"));
      }
    } catch (err) {
      console.error("Google SSO 오류:", err);
      setError(t("errors.auth"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <ContentWrapper>
        <LogoContainer>
          <SubHubLogo size={120} />
          <Title style={{ color: theme.text }}>{t("common.appName")}</Title>
          <Subtitle style={{ color: theme.textSecondary }}>
            {t("auth.loginScreen.subtitle")}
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
                  {t("auth.loginScreen.googleSignIn")}
                </GoogleButtonText>
              </>
            )}
          </GoogleButton>

          <PolicyContainer>
            <PolicyText style={{ color: theme.textSecondary }}>
              {t("auth.loginScreen.agreementText", {
                tos: t("auth.loginScreen.tos"),
                privacyPolicy: t("auth.loginScreen.privacyPolicy"),
              })}{" "}
              <PolicyLink
                style={{ color: theme.primary }}
                onPress={() => navigation.navigate("TermsOfService")}
              >
                {t("auth.loginScreen.tos")}
              </PolicyLink>{" "}
              <PolicyLink
                style={{ color: theme.primary }}
                onPress={() => navigation.navigate("PrivacyPolicy")}
              >
                {t("auth.loginScreen.privacyPolicy")}
              </PolicyLink>
            </PolicyText>
          </PolicyContainer>
        </BottomContainer>
      </ContentWrapper>
    </Container>
  );
}
