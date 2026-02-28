import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  translations,
  SupportedLocale,
  supportedLocales,
  defaultLocale,
  TranslationKeys,
} from "../locales";
import { STORAGE_KEYS } from "../constants/storageKeys";

// LocalizationContext 타입 정의
interface LocalizationContextProps {
  locale: SupportedLocale;
  t: (key: string, params?: Record<string, string>) => string;
  changeLanguage: (locale: SupportedLocale) => Promise<void>;
  isLoading: boolean;
}

interface LocalizationProviderProps {
  children: ReactNode;
}

const LocalizationContext = createContext<LocalizationContextProps | undefined>(
  undefined,
);

const LOCALE_STORAGE_KEY = STORAGE_KEYS.LOCALE_PREFERENCE;

export default function LocalizationProvider({
  children,
}: LocalizationProviderProps) {
  const [locale, setLocale] = useState<SupportedLocale>(defaultLocale);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initializeLocale = async () => {
      try {
        // 1. AsyncStorage에서 저장된 언어 설정 확인 (Requirement 3.5)
        const savedLocale = await AsyncStorage.getItem(LOCALE_STORAGE_KEY);

        if (
          savedLocale &&
          supportedLocales.includes(savedLocale as SupportedLocale)
        ) {
          setLocale(savedLocale as SupportedLocale);
        } else {
          // 2. 저장된 설정이 없으면 기기 언어 감지 (Requirement 1.1)
          const deviceLocales = getLocales();
          const deviceLanguage = deviceLocales[0]?.languageCode;

          // 3. 지원하는 언어인지 확인 (Requirement 1.2, 1.3)
          if (
            deviceLanguage &&
            supportedLocales.includes(deviceLanguage as SupportedLocale)
          ) {
            setLocale(deviceLanguage as SupportedLocale);
            // 감지된 언어를 저장
            await AsyncStorage.setItem(LOCALE_STORAGE_KEY, deviceLanguage);
          } else {
            // 지원하지 않는 언어는 영어로 폴백 (Requirement 1.3)
            setLocale(defaultLocale);
            await AsyncStorage.setItem(LOCALE_STORAGE_KEY, defaultLocale);
          }
        }
      } catch (error) {
        console.error("언어 설정 초기화 오류:", error);
        // 오류 발생 시 기본 언어 사용
        setLocale(defaultLocale);
      } finally {
        setIsLoading(false);
      }
    };

    initializeLocale();
  }, []);

  // 언어 변경 함수 (Requirements: 3.3, 3.4)
  const changeLanguage = async (newLocale: SupportedLocale): Promise<void> => {
    try {
      // AsyncStorage에 언어 설정 저장 (Requirement 3.4)
      await AsyncStorage.setItem(LOCALE_STORAGE_KEY, newLocale);
      // 상태 업데이트 (Requirement 3.3)
      setLocale(newLocale);
    } catch (error) {
      console.error("언어 변경 오류:", error);
      throw error;
    }
  };

  // 번역 함수 (Requirements: 2.3, 2.4, 2.5)
  const t = (key: string, params?: Record<string, string>): string => {
    try {
      // 중첩된 키 경로 지원 (예: 'auth.loginScreen.welcome') (Requirement 2.3)
      const keys = key.split(".");
      let translation: any = translations[locale];

      // 키 경로를 따라 번역 찾기
      for (const k of keys) {
        if (
          translation &&
          typeof translation === "object" &&
          k in translation
        ) {
          translation = translation[k];
        } else {
          translation = undefined;
          break;
        }
      }

      // 번역을 찾지 못한 경우 영어로 폴백 (Requirement 2.5)
      if (typeof translation !== "string") {
        if (__DEV__) {
          console.warn(
            `번역 키 누락: "${key}" (언어: ${locale}), 영어로 폴백합니다.`,
          );
        }

        // 영어 번역에서 찾기
        let fallbackTranslation: any = translations[defaultLocale];
        for (const k of keys) {
          if (
            fallbackTranslation &&
            typeof fallbackTranslation === "object" &&
            k in fallbackTranslation
          ) {
            fallbackTranslation = fallbackTranslation[k];
          } else {
            fallbackTranslation = undefined;
            break;
          }
        }

        // 영어에도 없으면 키 자체를 반환
        if (typeof fallbackTranslation !== "string") {
          if (__DEV__) {
            console.warn(`번역 키 누락: "${key}" (영어에도 없음)`);
          }
          return key;
        }

        translation = fallbackTranslation;
      }

      // 플레이스홀더 치환 ({{variableName}} 형식) (Requirement 2.4)
      if (params) {
        Object.keys(params).forEach((paramKey) => {
          const placeholder = `{{${paramKey}}}`;
          translation = translation.replace(
            new RegExp(placeholder, "g"),
            params[paramKey],
          );
        });
      }

      return translation;
    } catch (error) {
      console.error(`번역 오류 (키: ${key}):`, error);
      return key;
    }
  };

  const contextValue: LocalizationContextProps = {
    locale,
    t,
    changeLanguage,
    isLoading,
  };

  // 언어 설정이 로드될 때까지 렌더링 지연
  if (isLoading) return null;

  return (
    <LocalizationContext.Provider value={contextValue}>
      {children}
    </LocalizationContext.Provider>
  );
}

// LocalizationContext를 사용하기 위한 커스텀 훅
export const useLocalization = (): LocalizationContextProps => {
  const context = useContext(LocalizationContext);
  if (context === undefined) {
    throw new Error(
      "useLocalization must be used within a LocalizationProvider",
    );
  }
  return context;
};
