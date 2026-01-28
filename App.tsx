import { useEffect } from "react";
import mobileAds from "react-native-google-mobile-ads";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import FontLoader from "./components/FontLoader";
import LocalizationProvider from "./context/LocalizationProvider";
import ThemeProvider from "./context/ThemeProvider";
import ToastProvider from "./context/ToastProvider";
import { AIPhotoProvider } from "./context/AIPhotoProvider";
import AppNaviContainer from "./navigations/AppNaviContainer";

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

export default function App() {
  useEffect(() => {
    // Google Mobile Ads 초기화
    mobileAds()
      .initialize()
      .then((adapterStatuses) => {
        if (__DEV__) {
          console.log("[AdMob] 초기화 완료:", adapterStatuses);
        }
      })
      .catch((error) => {
        console.error("[AdMob] 초기화 실패:", error);
      });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <FontLoader>
        <SafeAreaProvider>
          <LocalizationProvider>
            <ThemeProvider>
              <ToastProvider>
                <AIPhotoProvider>
                  <AppNaviContainer />
                </AIPhotoProvider>
              </ToastProvider>
            </ThemeProvider>
          </LocalizationProvider>
        </SafeAreaProvider>
      </FontLoader>
    </QueryClientProvider>
  );
}
