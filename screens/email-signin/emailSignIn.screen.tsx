import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { styled } from "styled-components";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../context/ThemeProvider";
import { useTranslation } from "../../hooks/useTranslation";
import { _spacing, _borderRadius } from "../../utils/responsive";
import { EmailSignInScreenProps } from "../../types/screens/email-signin";

const Container = styled(View)`
  flex: 1;
`;

const ScrollContainer = styled(ScrollView)`
  flex: 1;
`;

const ContentWrapper = styled(View)`
  flex: 1;
  padding: ${_spacing * 2}px;
`;

const InputContainer = styled(View)`
  margin-bottom: ${_spacing * 1.5}px;
`;

const InputLabel = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Medium";
  margin-bottom: ${_spacing / 2}px;
`;

const StyledInput = styled(TextInput)`
  height: 52px;
  border-radius: ${_borderRadius / 2}px;
  padding: 0 ${_spacing}px;
  font-size: 16px;
  font-family: "Paperlogy-Regular";
`;

const ErrorText = styled(Text)`
  font-size: 12px;
  font-family: "Paperlogy-Regular";
  margin-top: 4px;
`;

const SignInButton = styled(TouchableOpacity)`
  height: 52px;
  border-radius: ${_borderRadius / 2}px;
  justify-content: center;
  align-items: center;
  margin-top: ${_spacing}px;
`;

const SignInButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
  color: #ffffff;
`;

const FooterContainer = styled(View)`
  flex-direction: row;
  justify-content: center;
  align-items: center;
  margin-top: ${_spacing * 2}px;
`;

const FooterText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
`;

const FooterLink = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-SemiBold";
  margin-left: 4px;
`;

const EmailSignInScreen = ({
  email,
  password,
  isLoading,
  emailError,
  passwordError,
  onEmailChange,
  onPasswordChange,
  onSignIn,
  onNavigateToSignUp,
}: EmailSignInScreenProps) => {
  const theme = useColors();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
        <ScrollContainer
          contentContainerStyle={{
            flexGrow: 1,
            paddingBottom: insets.bottom + _spacing * 2,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <ContentWrapper>
            {/* 이메일 입력 */}
            <InputContainer>
              <InputLabel style={{ color: theme.text }}>
                {t("auth.email")}
              </InputLabel>
              <StyledInput
                style={{
                  backgroundColor: theme.surface,
                  borderWidth: 1,
                  borderColor: emailError ? theme.error : theme.border,
                  color: theme.text,
                }}
                placeholder={t("auth.emailPlaceholder")}
                placeholderTextColor={theme.textSecondary}
                value={email}
                onChangeText={onEmailChange}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
              />
              {emailError ? (
                <ErrorText style={{ color: theme.error }}>
                  {emailError}
                </ErrorText>
              ) : null}
            </InputContainer>

            {/* 비밀번호 입력 */}
            <InputContainer>
              <InputLabel style={{ color: theme.text }}>
                {t("auth.password")}
              </InputLabel>
              <StyledInput
                style={{
                  backgroundColor: theme.surface,
                  borderWidth: 1,
                  borderColor: passwordError ? theme.error : theme.border,
                  color: theme.text,
                }}
                placeholder={t("auth.passwordPlaceholder")}
                placeholderTextColor={theme.textSecondary}
                value={password}
                onChangeText={onPasswordChange}
                secureTextEntry
                autoCapitalize="none"
                editable={!isLoading}
              />
              {passwordError ? (
                <ErrorText style={{ color: theme.error }}>
                  {passwordError}
                </ErrorText>
              ) : null}
            </InputContainer>

            {/* 로그인 버튼 */}
            <SignInButton
              style={{ backgroundColor: theme.primary }}
              onPress={onSignIn}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <SignInButtonText>{t("auth.signInButton")}</SignInButtonText>
              )}
            </SignInButton>

            {/* 회원가입 링크 */}
            <FooterContainer>
              <FooterText style={{ color: theme.textSecondary }}>
                {t("auth.noAccount")}
              </FooterText>
              <TouchableOpacity
                onPress={onNavigateToSignUp}
                disabled={isLoading}
              >
                <FooterLink style={{ color: theme.primary }}>
                  {t("auth.goToSignUp")}
                </FooterLink>
              </TouchableOpacity>
            </FooterContainer>
          </ContentWrapper>
        </ScrollContainer>
      </KeyboardAvoidingView>
    </Container>
  );
};

export default EmailSignInScreen;
