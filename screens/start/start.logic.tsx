import { useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { supabase } from "../../utils/supabase/supabase";
import { useTranslation } from "../../hooks/useTranslation";
import { AuthStackList } from "../../navigations/AuthStack";
import StartScreen from "./start.screen";

// Google Sign-In 설정
GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_AUTH_WEB_CLIENT_ID,
});

const StartLogic = () => {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackList>>();
  const { t } = useTranslation();

  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  /**
   * 이메일 로그인 화면으로 이동
   */
  const handleEmailSignIn = () => {
    navigation.navigate("EmailSignIn");
  };

  /**
   * Google 로그인 처리
   * @react-native-google-signin/google-signin 사용
   * Supabase signInWithIdToken으로 인증
   */
  const handleGoogleSignIn = async () => {
    try {
      setIsGoogleLoading(true);

      // Google Play Services 확인
      await GoogleSignin.hasPlayServices();

      // Google 로그인 진행
      const signInResult = await GoogleSignin.signIn();

      // idToken 추출
      const idToken = signInResult?.data?.idToken;

      if (!idToken) {
        throw new Error("Google 로그인에서 ID 토큰을 받지 못했습니다.");
      }

      // Supabase에 Google ID 토큰으로 로그인
      const { error } = await supabase.auth.signInWithIdToken({
        provider: "google",
        token: idToken,
      });

      if (error) {
        throw error;
      }

      // 로그인 성공 - App.tsx에서 세션 변경 감지하여 화면 전환
    } catch (error: any) {
      console.error("Google 로그인 오류:", error);

      // 사용자가 취소한 경우는 에러 표시하지 않음
      if (error?.code !== "SIGN_IN_CANCELLED") {
        Alert.alert(t("common.error"), error?.message || t("auth.signInError"));
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <StartScreen
      isLoading={isLoading}
      isGoogleLoading={isGoogleLoading}
      onEmailSignIn={handleEmailSignIn}
      onGoogleSignIn={handleGoogleSignIn}
    />
  );
};

export default StartLogic;
