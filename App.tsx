import { SafeAreaProvider } from "react-native-safe-area-context";
import FontLoader from "./components/FontLoader";
import ThemeProvider from "./context/ThemeProvider";
import AuthProvider from "./context/AuthProvider";
import AppNaviContainer from "./navigations/AppNaviContainer";

export default function App() {
  return (
    <FontLoader>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <AppNaviContainer />
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </FontLoader>
  );
}
