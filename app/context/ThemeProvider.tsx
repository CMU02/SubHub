// 테마 설정 (라이트 / 다크 / 시스템)
// - 고른 값을 저장소에 두고, Uniwind(v2 화면·HeroUI) 테마를 같은 값으로 맞춤. "system"이면 기기 설정을 따름
// - 색은 Uniwind 토큰(global.css)이 담당하므로 여기서는 설정값과 지금 어두운지(isDark: 상태 표시줄·OS 시트 색)만 내줌
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import { Uniwind } from "uniwind";
import { STORAGE_KEYS } from "../constants/storageKeys";

export type ThemePreference = "light" | "dark" | "system";

interface ThemeContextProps {
  isDark: boolean;
  themePreference: ThemePreference;
  /** 고른 값을 저장하고 바로 적용 */
  setThemePreference: (preference: ThemePreference) => void;
  /** 저장하지 않고 기본값(시스템)으로 되돌림. 모든 데이터 삭제 뒤 처음 켠 것처럼 보이게 할 때 씀 */
  resetThemePreference: () => void;
}

interface ThemeProviderProps {
  children: ReactNode;
  initialTheme?: ThemePreference;
}

const ThemeContext = createContext<ThemeContextProps | undefined>(undefined);
const THEME_STORAGE_KEY = STORAGE_KEYS.THEME_PREFERENCE;

const isThemePreference = (value: string | null): value is ThemePreference =>
  value === "light" || value === "dark" || value === "system";

export default function ThemeProvider({ children, initialTheme = "system" }: ThemeProviderProps) {
  const systemColorScheme = useColorScheme();
  const [themePreference, setPreference] = useState<ThemePreference>(initialTheme);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const isDark =
    themePreference === "system" ? systemColorScheme === "dark" : themePreference === "dark";

  // 저장된 설정 불러오기
  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (isThemePreference(saved)) setPreference(saved);
      })
      .catch((error) => console.error("테마 설정 불러오기 오류:", error))
      .finally(() => setIsLoading(false));
  }, []);

  // Uniwind(v2 화면·HeroUI) 테마를 같은 설정으로 맞춤. "system"이면 기기 설정을 따름
  useEffect(() => {
    if (!isLoading) Uniwind.setTheme(themePreference);
  }, [themePreference, isLoading]);

  const setThemePreference = (preference: ThemePreference) => {
    setPreference(preference);
    AsyncStorage.setItem(THEME_STORAGE_KEY, preference).catch((error) =>
      console.error("테마 설정 저장 오류:", error),
    );
  };

  const resetThemePreference = () => setPreference("system");

  // 설정을 불러오기 전에는 그리지 않음 (처음 화면이 다른 테마로 번쩍이지 않게)
  if (isLoading) return null;

  return (
    <ThemeContext.Provider
      value={{ isDark, themePreference, setThemePreference, resetThemePreference }}
    >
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
