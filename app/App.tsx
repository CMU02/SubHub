import "./global.css";
import * as Sentry from "@sentry/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NavigationBar } from "expo-navigation-bar";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { type HeroUINativeConfig, HeroUINativeProvider } from "heroui-native";
import { useEffect } from "react";
import { AppState, LogBox } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";
import FontLoader from "./components/FontLoader";
import NoticeHost from "./components/NoticeHost";
import ReduceMotionSync from "./components/ReduceMotionSync";
import LocalizationProvider from "./context/LocalizationProvider";
import ThemeProvider, { useTheme } from "./context/ThemeProvider";
import AppNaviContainer from "./navigations/AppNaviContainer";
import AdsConsentService from "./services/adsConsentService";
import { syncReminders } from "./services/notificationService";
import { buildSentryOptions } from "./services/sentryOptions";
import { useAIPhotoStore } from "./stores/useAIPhotoStore";
import { useSettingsStore } from "./stores/useSettingsStore";

// Sentry 오류 수집 (옵션은 services/sentryOptions.ts: 릴리스 빌드에서만 켜고, 추적·추적 헤더 없음)
Sentry.init(buildSentryOptions({ dsn: process.env.EXPO_PUBLIC_SENTRY_DSN, isDev: __DEV__ }));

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

// 개발 빌드에서는 UMP 동의 폼이 없어 매번 실패 로그가 뜨므로 화면 경고만 숨김 (콘솔에는 남음)
if (__DEV__) LogBox.ignoreLogs(["[AdsConsent]"]);

// HeroUI Native 전역 설정
// - 글자 크기 접근성 설정은 따르되 레이아웃이 무너지지 않도록 1.5배로 제한
// - 확인 알림은 v2 NoticeHost(iOS Notice / Android Snackbar)가 담당하므로 HeroUI 토스트는 끔
const heroConfig: HeroUINativeConfig = {
  textProps: { maxFontSizeMultiplier: 1.5 },
  textInputProps: { maxFontSizeMultiplier: 1.5 },
  toast: false,
  devInfo: { stylingPrinciples: false },
};

// ThemeProvider 내부에서 isDark를 읽어야 하므로 별도 컴포넌트로 분리
function ThemedApp() {
  const { isDark } = useTheme();
  const background = useCSSVariable("--background") as string | undefined;

  // 창(root view) 배경을 앱 배경색과 맞춤. Android에서는 투명한 시스템 내비게이션 바 뒤와
  // 화면 전환 중 드러나는 바탕이 이 색이라, 다크 모드에서 흰 띠가 보이지 않게 함
  useEffect(() => {
    if (background) SystemUI.setBackgroundColorAsync(background).catch(() => {});
  }, [background]);

  // Zustand AIPhoto store 초기화, 저장된 표시 통화(설정 → 통화) 읽기
  useEffect(() => {
    useAIPhotoStore.getState().initialize();
    useSettingsStore.getState().loadDisplayCurrency();
  }, []);

  // 앱을 켤 때와 돌아올 때 앞으로의 결제 알림을 다시 채움 (하루에 한 번이면 충분해 나머지는 안에서 건너뜀)
  useEffect(() => {
    void syncReminders();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void syncReminders();
    });
    return () => subscription.remove();
  }, []);

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      {/* Android 시스템 내비게이션 바(버튼 색·대비 막)를 앱 테마에 맞춤. 시스템이 라이트여도 앱에서 다크를
          고르면 어두운 바가 되도록 직접 지정 (Appearance만 바꿔서는 바뀌지 않음). iOS에서는 아무 일도 안 함.
          style은 StatusBar처럼 버튼(내용) 색: "light" = 밝은 버튼·어두운 바 */}
      <NavigationBar style={isDark ? "light" : "dark"} />
      <ReduceMotionSync />
      <AppNaviContainer />
      {/* 확인 알림 ("구독을 추가했어요"): 화면 위, 탭 바 바로 위에 뜸 */}
      <NoticeHost />
    </>
  );
}

function App() {
  useEffect(() => {
    // 광고 동의(UMP) 수집 후 허용된 경우에만 Google Mobile Ads 초기화.
    // 오류는 initialize 안에서 처리하므로 기다리지 않음
    void AdsConsentService.initialize();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <FontLoader>
          <SafeAreaProvider>
            <LocalizationProvider>
              <ThemeProvider>
                <HeroUINativeProvider config={heroConfig}>
                  <ThemedApp />
                </HeroUINativeProvider>
              </ThemeProvider>
            </LocalizationProvider>
          </SafeAreaProvider>
        </FontLoader>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

export default Sentry.wrap(App);
