import { useEffect } from "react";
import AdsConsentService from "./services/adsConsentService";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import FontLoader from "./components/FontLoader";
import LocalizationProvider from "./context/LocalizationProvider";
import ThemeProvider, { useTheme } from "./context/ThemeProvider";
import ToastProvider from "./context/ToastProvider";
import { useAIPhotoStore } from "./stores/useAIPhotoStore";
import AppNaviContainer from "./navigations/AppNaviContainer";
import { StatusBar } from "expo-status-bar";
import * as Sentry from "@sentry/react-native";

// Sentry 오류 수집 (DSN이 설정된 릴리스 빌드에서만 활성화)
// - 개인정보 보호: 기본 PII 전송 끔, 세션 리플레이·성능 추적 미사용
const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;
Sentry.init({
  dsn: SENTRY_DSN,
  enabled: !!SENTRY_DSN && !__DEV__,
  environment: __DEV__ ? "development" : "production",
  sendDefaultPii: false,
  tracesSampleRate: 0,
});

// QueryClient 인스턴스 생성
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2, // 실패 시 2번 재시도
      staleTime: 5 * 60 * 1000, // 5분간 데이터를 fresh로 간주
      gcTime: 10 * 60 * 1000, // 10분간 캐시 유지
    },
    mutations: {
      retry: 1, // mutation은 1번만 재시도
    },
  },
});

// ThemeProvider 내부에서 isDark를 읽어야 하므로 별도 컴포넌트로 분리
function ThemedApp() {
  const { isDark } = useTheme();

  // Zustand AIPhoto store 초기화
  useEffect(() => {
    useAIPhotoStore.getState().initialize();
  }, []);

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ToastProvider>
        <AppNaviContainer />
      </ToastProvider>
    </>
  );
}

function App() {
  useEffect(() => {
    // 광고 동의(UMP) 수집 후 허용된 경우에만 Google Mobile Ads 초기화
    AdsConsentService.initialize();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <FontLoader>
        <SafeAreaProvider>
          <LocalizationProvider>
            <ThemeProvider>
              <ThemedApp />
            </ThemeProvider>
          </LocalizationProvider>
        </SafeAreaProvider>
      </FontLoader>
    </QueryClientProvider>
  );
}

export default Sentry.wrap(App);
