import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { View, Text, StyleSheet } from "react-native";
import FontLoader from "./components/FontLoader";
import LocalizationProvider from "./context/LocalizationProvider";
import ThemeProvider from "./context/ThemeProvider";
import AuthProvider from "./context/AuthProvider";
import ToastProvider from "./context/ToastProvider";
import AppNaviContainer from "./navigations/AppNaviContainer";
import { configureGoogleSignIn } from "./utils/googleSignIn";
import { validateEnvironmentVariables } from "./utils/validateEnv";
import mobileAds from "react-native-google-mobile-ads";

export default function App() {
  const [envValidation, setEnvValidation] = useState<{
    isValid: boolean;
    errorMessage?: string;
  } | null>(null);

  useEffect(() => {
    // 환경 변수 검증 (Requirement 1.3)
    const validation = validateEnvironmentVariables();
    setEnvValidation(validation);

    if (validation.isValid) {
      // Google Sign-In 초기화 (앱 시작 시 한 번만 실행)
      configureGoogleSignIn();

      // Google Mobile Ads 초기화
      mobileAds()
        .initialize()
        .then((adapterStatuses) => {
          console.log("[AdMob] 초기화 완료:", adapterStatuses);
        })
        .catch((error) => {
          console.error("[AdMob] 초기화 실패:", error);
        });
    } else {
      // 환경 변수 오류를 콘솔에 출력
      console.error(validation.errorMessage);
    }
  }, []);

  // 환경 변수 검증 실패 시 오류 화면 표시
  if (envValidation && !envValidation.isValid) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>⚠️ 환경 변수 오류</Text>
        <Text style={styles.errorMessage}>{envValidation.errorMessage}</Text>
      </View>
    );
  }

  // 환경 변수 검증 중
  if (!envValidation) {
    return null;
  }

  return (
    <FontLoader>
      <SafeAreaProvider>
        <LocalizationProvider>
          <ThemeProvider>
            <ToastProvider>
              <AuthProvider>
                <AppNaviContainer />
              </AuthProvider>
            </ToastProvider>
          </ThemeProvider>
        </LocalizationProvider>
      </SafeAreaProvider>
    </FontLoader>
  );
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#e74c3c",
  },
  errorMessage: {
    fontSize: 14,
    color: "#333",
    textAlign: "left",
    fontFamily: "monospace",
    lineHeight: 20,
  },
});
