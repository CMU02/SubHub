import { useLocalization } from "../context/LocalizationProvider";
import type { SupportedLocale } from "../locales";

/**
 * useTranslation 훅의 반환 타입
 *
 * @property t - 번역 함수: 키와 선택적 파라미터를 받아 번역된 문자열 반환
 * @property locale - 현재 활성화된 언어 코드 ('en', 'ko', 'ja')
 * @property changeLanguage - 언어 변경 함수
 */
interface UseTranslationReturn {
  t: (key: string, params?: Record<string, string>) => string;
  locale: SupportedLocale;
  changeLanguage: (locale: SupportedLocale) => Promise<void>;
}

/**
 * LocalizationContext에 접근하기 위한 편의 훅
 *
 * 번역 함수(t), 현재 언어(locale), 언어 변경 함수(changeLanguage)를 제공합니다.
 *
 * @example
 * ```typescript
 * const { t, locale, changeLanguage } = useTranslation();
 *
 * // 기본 번역
 * const welcomeText = t('auth.loginScreen.welcome');
 *
 * // 플레이스홀더가 있는 번역
 * const totalCost = t('dashboard.totalCost', { amount: '₩15,000' });
 *
 * // 언어 변경
 * await changeLanguage('ko');
 * ```
 *
 * @throws {Error} LocalizationProvider 외부에서 사용 시 에러 발생
 * @returns {UseTranslationReturn} 번역 관련 함수와 상태
 *
 * @requirements 2.3 - 번역 함수 접근을 위한 커스텀 훅
 */
export function useTranslation(): UseTranslationReturn {
  const { t, locale, changeLanguage } = useLocalization();

  return {
    t,
    locale,
    changeLanguage,
  };
}
