import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { STORAGE_KEYS } from "../constants/storageKeys";
import { defaultLocale, type SupportedLocale, supportedLocales, translations } from "../locales";
import { syncReminderLanguage } from "../services/notificationService";

// LocalizationContext 타입 정의
interface LocalizationContextProps {
  locale: SupportedLocale;
  t: (key: string, params?: Record<string, string>) => string;
  changeLanguage: (locale: SupportedLocale) => Promise<void>;
  /** 저장된 언어를 지운 뒤 기기 언어로 되돌림 (모든 데이터 삭제 뒤 처음 켠 것처럼). 바뀐 언어를 돌려줌 */
  resetLanguage: () => Promise<SupportedLocale>;
  isLoading: boolean;
}

interface LocalizationProviderProps {
  children: ReactNode;
}

const LocalizationContext = createContext<LocalizationContextProps | undefined>(undefined);

const LOCALE_STORAGE_KEY = STORAGE_KEYS.LOCALE_PREFERENCE;

/** 기기 언어가 지원 언어면 그 언어, 아니면 영어 (Requirements 1.1~1.3) */
const detectDeviceLocale = (): SupportedLocale => {
  const deviceLanguage = getLocales()[0]?.languageCode;
  return deviceLanguage && supportedLocales.includes(deviceLanguage as SupportedLocale)
    ? (deviceLanguage as SupportedLocale)
    : defaultLocale;
};

/** 점 경로(keys)를 따라 번역 문자열을 찾음. 없거나 문자열이 아니면 undefined */
const lookup = (dict: unknown, keys: string[]): string | undefined => {
  let node: unknown = dict;
  for (const k of keys) {
    if (typeof node !== "object" || node === null || !(k in node)) return undefined;
    node = (node as Record<string, unknown>)[k];
  }
  return typeof node === "string" ? node : undefined;
};

export default function LocalizationProvider({ children }: LocalizationProviderProps) {
  const [locale, setLocale] = useState<SupportedLocale>(defaultLocale);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initializeLocale = async () => {
      try {
        // 1. AsyncStorage에서 저장된 언어 설정 확인 (Requirement 3.5)
        const savedLocale = await AsyncStorage.getItem(LOCALE_STORAGE_KEY);

        if (savedLocale && supportedLocales.includes(savedLocale as SupportedLocale)) {
          setLocale(savedLocale as SupportedLocale);
        } else {
          // 2. 저장된 설정이 없으면 기기 언어 감지 후 저장 (지원하지 않으면 영어)
          const detected = detectDeviceLocale();
          setLocale(detected);
          await AsyncStorage.setItem(LOCALE_STORAGE_KEY, detected);
        }
      } catch (error) {
        console.error("언어 설정 초기화 오류:", error);
        // 오류 발생 시 기본 언어 사용
        setLocale(defaultLocale);
      } finally {
        setIsLoading(false);
      }
      // 예전 버전이 한국어로 예약해 둔 알림을 앱 언어로 바꿈. 이미 맞으면 그대로 둠
      void syncReminderLanguage();
    };

    // 오류는 initializeLocale 안에서 처리하므로 기다리지 않음
    void initializeLocale();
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
    // 알림 문구는 예약할 때 정해지므로 새 언어로 다시 예약 (기다리지 않음. 오류는 안에서 처리)
    void syncReminderLanguage();
  };

  // 모든 데이터 삭제 뒤: 다음에 앱을 켤 때처럼 기기 언어를 따름 (저장소 키는 이미 지워져 있음)
  const resetLanguage = async (): Promise<SupportedLocale> => {
    const detected = detectDeviceLocale();
    setLocale(detected);
    await AsyncStorage.setItem(LOCALE_STORAGE_KEY, detected);
    return detected;
  };

  // 번역 함수 (Requirements: 2.3, 2.4, 2.5)
  const t = (key: string, params?: Record<string, string>): string => {
    try {
      // 중첩된 키 경로 지원 (예: 'auth.loginScreen.welcome') (Requirement 2.3)
      const keys = key.split(".");
      let translation = lookup(translations[locale], keys);

      // 번역을 찾지 못한 경우 영어로 폴백 (Requirement 2.5)
      if (translation === undefined) {
        if (__DEV__) {
          console.warn(`번역 키 누락: "${key}" (언어: ${locale}), 영어로 폴백합니다.`);
        }
        translation = lookup(translations[defaultLocale], keys);

        // 영어에도 없으면 키 자체를 반환
        if (translation === undefined) {
          if (__DEV__) {
            console.warn(`번역 키 누락: "${key}" (영어에도 없음)`);
          }
          return key;
        }
      }

      // 플레이스홀더 치환 ({{variableName}} 형식) (Requirement 2.4)
      let text = translation;
      if (params) {
        for (const [paramKey, value] of Object.entries(params)) {
          text = text.replace(new RegExp(`{{${paramKey}}}`, "g"), value);
        }
      }

      return text;
    } catch (error) {
      console.error(`번역 오류 (키: ${key}):`, error);
      return key;
    }
  };

  const contextValue: LocalizationContextProps = {
    locale,
    t,
    changeLanguage,
    resetLanguage,
    isLoading,
  };

  // 언어 설정이 로드될 때까지 렌더링 지연
  if (isLoading) return null;

  return (
    <LocalizationContext.Provider value={contextValue}>{children}</LocalizationContext.Provider>
  );
}

// LocalizationContext를 사용하기 위한 커스텀 훅
export const useLocalization = (): LocalizationContextProps => {
  const context = useContext(LocalizationContext);
  if (context === undefined) {
    throw new Error("useLocalization must be used within a LocalizationProvider");
  }
  return context;
};
