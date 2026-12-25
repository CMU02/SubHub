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

/** 검색 결과와 공유에 쓰는 짧은 설명. 방침 첫 문단은 길어서 잘림 */
export const POLICY_DESCRIPTIONS: Record<Locale, string> = {
  ko: "SubHub 앱이 구독 정보, AI 촬영 사진, 광고와 오류 분석에 쓰는 기기 정보를 어떻게 처리하는지 안내합니다.",
  en: "How the SubHub app handles your subscription data, AI capture photos, and the device information used for ads and error reports.",
  ja: "SubHubアプリがサブスク情報、AI撮影の写真、広告とエラー分析に使う端末情報をどう扱うかを説明します。",
};
