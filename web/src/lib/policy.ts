// 개인정보처리방침 문구. 앱과 같은 파일을 읽어 내용이 어긋나지 않게 함
import type { Locale } from "@/content/locales";
import en from "../../../app/locales/en.json";
import ja from "../../../app/locales/ja.json";
import ko from "../../../app/locales/ko.json";

export const POLICY_MESSAGES = {
  ko: ko.privacyPolicy,
  en: en.privacyPolicy,
  ja: ja.privacyPolicy,
};

export const POLICY_TITLES: Record<Locale, string> = {
  ko: ko.settings.privacyPolicy,
  en: en.settings.privacyPolicy,
  ja: ja.settings.privacyPolicy,
};
