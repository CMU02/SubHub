// 번역 리소스 파일 import
import en from "./en.json";
import ja from "./ja.json";
import ko from "./ko.json";

// 지원하는 언어 타입
export type SupportedLocale = "en" | "ko" | "ja";

// 번역 객체의 타입 정의 (영어 번역을 기준으로 타입 추론)
export type TranslationKeys = typeof en;

// 중첩된 키 경로를 위한 타입 유틸리티
type PathImpl<T, Key extends keyof T> = Key extends string
  ? T[Key] extends Record<string, unknown>
    ?
        | `${Key}.${PathImpl<T[Key], Exclude<keyof T[Key], keyof unknown[]>> & string}`
        | `${Key}.${Exclude<keyof T[Key], keyof unknown[]> & string}`
    : never
  : never;

type PathImpl2<T> = PathImpl<T, keyof T> | keyof T;

export type TranslationPath =
  PathImpl2<TranslationKeys> extends string | keyof TranslationKeys
    ? PathImpl2<TranslationKeys>
    : keyof TranslationKeys;

// 번역 리소스 객체
export const translations: Record<SupportedLocale, TranslationKeys> = {
  en,
  ko,
  ja,
};

// 지원하는 언어 목록
export const supportedLocales: SupportedLocale[] = ["en", "ko", "ja"];

// 언어 표시 이름
export const localeNames: Record<SupportedLocale, string> = {
  en: "English",
  ko: "한국어",
  ja: "日本語",
};

// 기본 언어
export const defaultLocale: SupportedLocale = "en";
