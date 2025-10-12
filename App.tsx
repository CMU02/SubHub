import { SafeAreaProvider } from "react-native-safe-area-context";
import FontLoader from "./components/FontLoader";
import ThemeProvider from "./context/ThemeProvider";
import AppNaviContainer from "./navigations/AppNaviContainer";

export default function App() {
  return (
    <FontLoader>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppNaviContainer />
        </ThemeProvider>
      </SafeAreaProvider>
    </FontLoader>
  );
}
