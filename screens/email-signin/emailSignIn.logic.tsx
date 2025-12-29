import { useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { supabase } from "../../utils/supabase/supabase";
import { useTranslation } from "../../hooks/useTranslation";
import { AuthStackList } from "../../navigations/AuthStack";
import EmailSignInScreen from "./emailSignIn.screen";

const EmailSignInLogic = () => {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackList>>();
  const { t } = useTranslation();

  // 입력 상태
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);

  // 에러 상태
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  /**
   * 이메일 유효성 검사
   */
  const validateEmail = (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!value.trim()) {
      setEmailError(t("auth.requiredField"));
      return false;
    }
    if (!emailRegex.test(value)) {
      setEmailError(t("auth.invalidEmail"));
      return false;
    }
    setEmailError("");
    return true;
  };

  /**
   * 비밀번호 유효성 검사
   */
  const validatePassword = (value: string): boolean => {
    if (!value) {
      setPasswordError(t("auth.requiredField"));
      return false;
    }
    if (value.length < 6) {
      setPasswordError(t("auth.passwordTooShort"));
      return false;
    }
    setPasswordError("");
    return true;
  };

  /**
   * 이메일 입력 핸들러
   */
  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (emailError) {
      validateEmail(text);
    }
  };

  /**
   * 비밀번호 입력 핸들러
   */
  const handlePasswordChange = (text: string) => {
    setPassword(text);
    if (passwordError) {
      validatePassword(text);
    }
  };

  /**
   * 로그인 처리
   */
  const handleSignIn = async () => {
    // 유효성 검사
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);

    if (!isEmailValid || !isPasswordValid) {
      return;
    }

    try {
      setIsLoading(true);

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        throw error;
      }

      // 로그인 성공 - App.tsx에서 세션 변경 감지하여 화면 전환
    } catch (error: any) {
      console.error("로그인 오류:", error);
      Alert.alert(t("common.error"), error?.message || t("auth.signInError"));
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 회원가입 화면으로 이동
   */
  const handleNavigateToSignUp = () => {
    navigation.navigate("EmailSignUp");
  };

  return (
    <EmailSignInScreen
      email={email}
      password={password}
      isLoading={isLoading}
      emailError={emailError}
      passwordError={passwordError}
      onEmailChange={handleEmailChange}
      onPasswordChange={handlePasswordChange}
      onSignIn={handleSignIn}
      onNavigateToSignUp={handleNavigateToSignUp}
    />
  );
};

export default EmailSignInLogic;
