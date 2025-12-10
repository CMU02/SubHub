import { useEffect } from "react";
import mobileAds from "react-native-google-mobile-ads";
import { SafeAreaProvider } from "react-native-safe-area-context";
import FontLoader from "./components/FontLoader";
import LocalizationProvider from "./context/LocalizationProvider";
import ThemeProvider from "./context/ThemeProvider";
import ToastProvider from "./context/ToastProvider";
import AppNaviContainer from "./navigations/AppNaviContainer";

export default function App() {
  useEffect(() => {
    // Google Mobile Ads 초기화
    mobileAds()
      .initialize()
      .then((adapterStatuses) => {
        console.log("[AdMob] 초기화 완료:", adapterStatuses);
      })
      .catch((error) => {
        console.error("[AdMob] 초기화 실패:", error);
      });
  }, []);

  return (
    <FontLoader>
      <SafeAreaProvider>
        <LocalizationProvider>
          <ThemeProvider>
            <ToastProvider>
              <AppNaviContainer />
            </ToastProvider>
          </ThemeProvider>
        </LocalizationProvider>
      </SafeAreaProvider>
    </FontLoader>
  );
}
