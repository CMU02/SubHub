import AsyncStorage from "@react-native-async-storage/async-storage";
import ColorTheme, { darkColors, lightColors } from "../utils/ColorTheme";
import { Colors } from "../types/Theme";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { useColorScheme } from "react-native";
import { STORAGE_KEYS } from "../constants/storageKeys";
import { Uniwind } from "uniwind";

export type ThemePreference = "light" | "dark" | "system";
interface ThemeContextProps {
  theme: Colors;
  isDark: boolean;
  themePreference: ThemePreference;
  toggleTheme: () => void;
  setTheme: (isDark: boolean) => void;
  setThemePreference: (preference: ThemePreference) => void;
}
interface ThemeProviderProps {
  children: ReactNode;
  initialTheme?: ThemePreference;
}

const ThemeContext = createContext<ThemeContextProps | undefined>(undefined);
const THEME_STORAGE_KEY = STORAGE_KEYS.THEME_PREFERENCE;

export default function ThemeProvider({
  children,
  initialTheme = "system",
}: ThemeProviderProps) {
  const systemColorSchema = useColorScheme();
  const [themePreference, setThemePreference] =
    useState<ThemePreference>(initialTheme);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const isDark =
    themePreference === "system"
      ? systemColorSchema === "dark"
      : themePreference === "dark";

  const theme = ColorTheme(isDark);

  useEffect(() => {
    const loadThemePreference = async () => {
      try {
        const saveTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (saveTheme && ["light", "dark", "system"].includes(saveTheme)) {
          setThemePreference(saveTheme as ThemePreference);
        }
      } catch (error) {
        console.error("Error loading Theme preference : ", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadThemePreference();
  }, []);

  // Uniwind(v2 화면·HeroUI) 테마를 같은 설정으로 맞춤. "system"이면 기기 설정을 따름
  useEffect(() => {
    if (!isLoading) Uniwind.setTheme(themePreference);
  }, [themePreference, isLoading]);

  // Save Theme Preference to storage
  const saveThemePreference = async (preference: ThemePreference) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch (error) {
      console.error("Error saving theme preference: ", error);
    }
  };

  // Toggle between light and dark (ignores system preference)
  const toggleTheme = () => {
    const newTheme = isDark ? "light" : "dark";
    setThemePreference(newTheme);
    saveThemePreference(newTheme);
  };

  // Set specific theme
  const setTheme = (shouldBeDark: boolean) => {
    const newTheme = shouldBeDark ? "dark" : "light";
    setThemePreference(newTheme);
    saveThemePreference(newTheme);
  };

  // Set theme preference (light, dark, system)
  const handleSetThemePreference = (preference: ThemePreference) => {
    setThemePreference(preference);
    saveThemePreference(preference);
  };

  const contextValue: ThemeContextProps = {
    theme,
    isDark,
    themePreference,
    toggleTheme,
    setTheme,
    setThemePreference: handleSetThemePreference,
  };

  // Don't render children until theme is load
  if (isLoading) return null; // or a loading spinner

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = (): ThemeContextProps => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

export const useColors = () => {
  const { theme } = useTheme();
  return theme;
};
