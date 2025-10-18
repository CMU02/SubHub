import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import FontLoader from "./components/FontLoader";
import ThemeProvider from "./context/ThemeProvider";
import AuthProvider from "./context/AuthProvider";
import ToastProvider from "./context/ToastProvider";
import AppNaviContainer from "./navigations/AppNaviContainer";
import { configureGoogleSignIn } from "./utils/googleSignIn";

export default function App() {
  useEffect(() => {
    // Google Sign-In 초기화 (앱 시작 시 한 번만 실행)
    configureGoogleSignIn();
  }, []);

  return (
    <FontLoader>
      <SafeAreaProvider>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <AppNaviContainer />
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </FontLoader>
  );
}
