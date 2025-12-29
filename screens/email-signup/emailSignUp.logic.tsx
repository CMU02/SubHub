import { useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { supabase } from "../../utils/supabase/supabase";
import { useTranslation } from "../../hooks/useTranslation";
import { AuthStackList } from "../../navigations/AuthStack";
import EmailSignUpScreen from "./emailSignUp.screen";

const EmailSignUpLogic = () => {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackList>>();
  const { t } = useTranslation();

  // 입력 상태
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);

  // 에러 상태
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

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
   * 비밀번호 확인 유효성 검사
   */
  const validateConfirmPassword = (value: string): boolean => {
    if (!value) {
      setConfirmPasswordError(t("auth.requiredField"));
      return false;
    }
    if (value !== password) {
      setConfirmPasswordError(t("auth.passwordMismatch"));
      return false;
    }
    setConfirmPasswordError("");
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
    // 비밀번호 확인 필드도 재검증
    if (confirmPassword && confirmPasswordError) {
      if (text === confirmPassword) {
        setConfirmPasswordError("");
      }
    }
  };

  /**
   * 비밀번호 확인 입력 핸들러
   */
  const handleConfirmPasswordChange = (text: string) => {
    setConfirmPassword(text);
    if (confirmPasswordError) {
      if (text === password) {
        setConfirmPasswordError("");
      } else if (text) {
        setConfirmPasswordError(t("auth.passwordMismatch"));
      }
    }
  };

  /**
   * 회원가입 처리
   */
  const handleSignUp = async () => {
    // 유효성 검사
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);
    const isConfirmPasswordValid = validateConfirmPassword(confirmPassword);

    if (!isEmailValid || !isPasswordValid || !isConfirmPasswordValid) {
      return;
    }

    try {
      setIsLoading(true);

      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (error) {
        throw error;
      }

      // 회원가입 성공
      Alert.alert(t("common.success"), t("auth.signUpSuccess"), [
        {
          text: t("common.ok"),
          onPress: () => navigation.navigate("EmailSignIn"),
        },
      ]);
    } catch (error: any) {
      console.error("회원가입 오류:", error);
      Alert.alert(t("common.error"), error?.message || t("auth.signUpError"));
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 로그인 화면으로 이동
   */
  const handleNavigateToSignIn = () => {
    navigation.navigate("EmailSignIn");
  };

  return (
    <EmailSignUpScreen
      email={email}
      password={password}
      confirmPassword={confirmPassword}
      isLoading={isLoading}
      emailError={emailError}
      passwordError={passwordError}
      confirmPasswordError={confirmPasswordError}
      onEmailChange={handleEmailChange}
      onPasswordChange={handlePasswordChange}
      onConfirmPasswordChange={handleConfirmPasswordChange}
      onSignUp={handleSignUp}
      onNavigateToSignIn={handleNavigateToSignIn}
    />
  );
};

export default EmailSignUpLogic;
