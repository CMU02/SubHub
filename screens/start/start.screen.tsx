import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { styled } from "styled-components";
import { useColors } from "../../context/ThemeProvider";
import { useTranslation } from "../../hooks/useTranslation";
import { _spacing, _borderRadius } from "../../utils/responsive";
import SubHubLogo from "../../components/SubHubLogo";
import GoogleLogo from "../../components/GoogleLogo";
import { StartScreenProps } from "../../types/screens/start";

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
  gap: ${_spacing}px;
`;

const AuthButton = styled(TouchableOpacity)`
  height: 52px;
  border-radius: ${_borderRadius / 2}px;
  justify-content: center;
  align-items: center;
  flex-direction: row;
  gap: ${_spacing}px;
`;

const AuthButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
`;

const GoogleButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Roboto-Medium";
`;

const StartScreen = ({
  isLoading,
  isGoogleLoading,
  onEmailSignIn,
  onGoogleSignIn,
}: StartScreenProps) => {
  const theme = useColors();
  const { t } = useTranslation();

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
          {/* 이메일 로그인 버튼 */}
          <AuthButton
            style={{ backgroundColor: theme.primary }}
            onPress={onEmailSignIn}
            disabled={isLoading || isGoogleLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <AuthButtonText style={{ color: "#FFFFFF" }}>
                {t("auth.emailSignIn")}
              </AuthButtonText>
            )}
          </AuthButton>

          {/* Google 로그인 버튼 */}
          <AuthButton
            style={{
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
            }}
            onPress={onGoogleSignIn}
            disabled={isLoading || isGoogleLoading}
          >
            {isGoogleLoading ? (
              <ActivityIndicator color={theme.text} />
            ) : (
              <>
                <GoogleLogo size={20} />
                <GoogleButtonText style={{ color: theme.text }}>
                  {t("auth.googleSignIn")}
                </GoogleButtonText>
              </>
            )}
          </AuthButton>
        </BottomContainer>
      </ContentWrapper>
    </Container>
  );
};

export default StartScreen;
