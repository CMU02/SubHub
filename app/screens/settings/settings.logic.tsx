// 설정 화면의 상태와 동작
// - 닉네임: 시트/대화상자에서 고친 값을 저장하고 확인 알림 ("닉네임을 변경했어요")
// - 언어: 시트에서 고르면 바로 저장·적용하고 시트를 닫음
// - 테마: 고르면 바로 저장·적용
// - 통화(표시 통화): 시트에서 고르면 바로 저장하고 시트를 닫음. 홈·결제 예정·분석·상세가 스토어를 보고 다시 그려짐
// - AI 촬영: 보상형 광고를 보면 1회 더 (오늘 받을 수 있는 횟수 안에서). 받으면 확인 알림
// - 광고 개인정보 보호 옵션: 동의 대상 지역에서만 행을 보이고, 누르면 UMP 양식을 엶
// - 모든 데이터 삭제: 확인 뒤 예약 알림을 취소하고 구독·설정 키를 지운 다음(domain/dataReset.ts),
//   화면 상태도 처음 켠 것처럼 되돌림 (구독 비움, 닉네임 비움, 통화 원화, 테마 시스템, 언어 기기 언어)
// 실패는 OS 알림(Alert)으로, 성공 확인은 v2 Notice/Snackbar로 알림 (구독 상세와 같은 방식)

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import * as Application from "expo-application";
import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { useLocalization } from "../../context/LocalizationProvider";
import { useTheme } from "../../context/ThemeProvider";
import { wipeLocalData } from "../../domain/dataReset";
import type { DisplayCurrency } from "../../domain/money";
import { useTranslation } from "../../hooks/useTranslation";
import { type SupportedLocale, translations } from "../../locales";
import type { SettingsStackList, TabStackNavigationProp } from "../../navigations/types";
import AdsConsentService from "../../services/adsConsentService";
import { useAIPhotoStore } from "../../stores/useAIPhotoStore";
import { showNotice } from "../../stores/useNoticeStore";
import { useSettingsStore } from "../../stores/useSettingsStore";
import { useSubscriptionStore } from "../../stores/useSubscriptionStore";
import SettingsScreen from "./settings.screen";

// 개발 빌드: 앱을 켤 때 볼 설정 상태 (screens/settings/devSample.ts). 릴리스에서는 항상 null
type DevSample = typeof import("./devSample");
const DEV: DevSample | null = __DEV__ ? require("./devSample") : null;
const DEV_STATE = DEV?.DEV_SETTINGS_AT_LAUNCH ?? null;

/** 앱 버전: 설치된 앱의 표시 버전 (iOS CFBundleShortVersionString / Android versionName) */
const APP_VERSION: string = Application.nativeApplicationVersion ?? "";

const SettingsLogic = () => {
  const navigation = useNavigation<TabStackNavigationProp<SettingsStackList, "SettingsRoot">>();
  const { t } = useTranslation();
  const { locale, changeLanguage, resetLanguage } = useLocalization();
  const { themePreference, setThemePreference, resetThemePreference } = useTheme();

  // 닉네임
  const storedNickname = useSettingsStore((s) => s.nickname);
  const loadNickname = useSettingsStore((s) => s.loadNickname);
  const saveNickname = useSettingsStore((s) => s.saveNickname);
  const resetNickname = useSettingsStore((s) => s.reset);
  // 샘플은 저장소 대신 메모리 닉네임을 씀
  const [devNickname, setDevNickname] = useState<string | null>(
    DEV_STATE ? (DEV?.DEV_NICKNAME ?? "") : null,
  );
  const nickname = devNickname ?? storedNickname;
  const [nicknameOpen, setNicknameOpen] = useState(DEV_STATE === "nickname");

  useEffect(() => {
    loadNickname();
  }, [loadNickname]);

  // AI 촬영 횟수
  const count = useAIPhotoStore((s) => s.count);
  const maxCount = useAIPhotoStore((s) => s.maxCount);
  const dailyAdCount = useAIPhotoStore((s) => s.dailyAdCount);
  const maxDailyAdCount = useAIPhotoStore((s) => s.maxDailyAdCount);
  const isAdLoading = useAIPhotoStore((s) => s.isAdLoading);
  const devAI = DEV?.devAIPhoto(DEV_STATE) ?? null;
  const aiCount = devAI?.count ?? count;
  const refillsLeft = devAI?.refillsLeft ?? Math.max(0, maxDailyAdCount - dailyAdCount);

  const handleWatchAd = useCallback(async () => {
    // 샘플에서는 실제 광고를 띄우지 않음
    if (devAI) return;
    const store = useAIPhotoStore.getState();
    if (!store.canWatchAd) return;
    if (!store.isAdLoaded) {
      Alert.alert(t("common.info"), t("aiPhoto.adLoadingError"));
      return;
    }
    await store.showAd(() => {
      store.incrementCount();
      showNotice(t("aiPhoto.refilled"));
    });
  }, [devAI, t]);

  // 광고 개인정보 보호 옵션 (동의 정보가 바뀌면 다시 확인)
  const [adPrivacyRequired, setAdPrivacyRequired] = useState(
    AdsConsentService.isPrivacyOptionsRequired(),
  );
  useEffect(
    () =>
      AdsConsentService.subscribe(() =>
        setAdPrivacyRequired(AdsConsentService.isPrivacyOptionsRequired()),
      ),
    [],
  );
  const handleOpenAdPrivacy = useCallback(async () => {
    try {
      await AdsConsentService.showPrivacyOptionsForm();
    } catch (error) {
      console.error("[Settings] 광고 개인정보 보호 옵션 표시 실패:", error);
      Alert.alert(t("common.error"), t("settings.adPrivacyOptionsError"));
    }
  }, [t]);

  // 표시 통화 (DEV_DISPLAY_CURRENCY로 덮어쓴 동안에는 스토어가 메모리에서만 바꿈)
  const displayCurrency = useSettingsStore((s) => s.displayCurrency);
  const saveDisplayCurrency = useSettingsStore((s) => s.saveDisplayCurrency);
  const [currencyOpen, setCurrencyOpen] = useState(DEV_STATE === "currency");
  const handleSelectCurrency = useCallback(
    (next: DisplayCurrency) => {
      setCurrencyOpen(false);
      if (next === displayCurrency) return;
      saveDisplayCurrency(next).catch((error) => {
        console.error("통화 변경 실패:", error);
        Alert.alert(t("common.error"), t("errors.generic"));
      });
    },
    [displayCurrency, saveDisplayCurrency, t],
  );

  // 언어
  const [languageOpen, setLanguageOpen] = useState(DEV_STATE === "language");
  const handleSelectLocale = useCallback(
    (next: SupportedLocale) => {
      setLanguageOpen(false);
      if (next === locale) return;
      changeLanguage(next).catch((error) => {
        console.error("언어 변경 실패:", error);
        Alert.alert(t("common.error"), t("errors.generic"));
      });
    },
    [locale, changeLanguage, t],
  );

  // 닉네임 저장
  const handleSaveNickname = useCallback(
    async (next: string) => {
      setNicknameOpen(false);
      if (next === nickname) return;
      if (devNickname != null) {
        setDevNickname(next);
        showNotice(t("settings.nicknameUpdated"));
        return;
      }
      try {
        await saveNickname(next);
        showNotice(t("settings.nicknameUpdated"));
      } catch (error) {
        console.error("닉네임 저장 오류:", error);
        Alert.alert(t("common.error"), t("errors.generic"));
      }
    },
    [nickname, devNickname, saveNickname, t],
  );

  // 모든 데이터 삭제
  const [deleteOpen, setDeleteOpen] = useState(DEV_STATE === "delete");
  const loadSubscriptions = useSubscriptionStore((s) => s.loadSubscriptions);

  const handleConfirmDeleteAll = useCallback(async () => {
    setDeleteOpen(false);
    // 개발 샘플로 연 확인에서는 아무것도 지우지 않음
    if (DEV_STATE) return;
    try {
      await wipeLocalData({
        removeKeys: (keys) => AsyncStorage.multiRemove(keys),
        cancelAllNotifications: () => Notifications.cancelAllScheduledNotificationsAsync(),
      });
    } catch (error) {
      console.error("모든 데이터 삭제 오류:", error);
      Alert.alert(t("common.error"), t("settings.deleteAllError"));
      return;
    }
    // 화면 상태를 처음 켠 것처럼 (다른 탭은 다시 볼 때 저장소에서 새로 읽음)
    resetNickname();
    resetThemePreference();
    await loadSubscriptions();
    // 언어도 기기 언어로 돌아가므로 확인 알림은 바뀐 언어로 씀
    let nextLocale: SupportedLocale = locale;
    try {
      nextLocale = await resetLanguage();
    } catch (error) {
      console.error("언어 초기화 오류:", error);
    }
    showNotice(translations[nextLocale].settings.deleteAllDone);
  }, [t, resetNickname, resetThemePreference, loadSubscriptions, locale, resetLanguage]);

  return (
    <SettingsScreen
      nickname={nickname}
      nicknameFallback={t("settings.nicknameDefault")}
      nicknameEditor={{
        open: nicknameOpen,
        onOpen: () => setNicknameOpen(true),
        onCancel: () => setNicknameOpen(false),
        onSave: handleSaveNickname,
      }}
      language={{
        value: locale,
        pickerOpen: languageOpen,
        onOpen: () => setLanguageOpen(true),
        onClose: () => setLanguageOpen(false),
        onSelect: handleSelectLocale,
      }}
      currency={{
        value: displayCurrency,
        pickerOpen: currencyOpen,
        onOpen: () => setCurrencyOpen(true),
        onClose: () => setCurrencyOpen(false),
        onSelect: handleSelectCurrency,
      }}
      themePreference={themePreference}
      onChangeTheme={setThemePreference}
      aiPhoto={{
        count: aiCount,
        maxCount,
        refillsLeft,
        isAdLoading: devAI ? false : isAdLoading,
        onWatchAd: handleWatchAd,
      }}
      version={APP_VERSION}
      onOpenPrivacyPolicy={() => navigation.navigate("PrivacyPolicy")}
      adPrivacy={{
        visible: adPrivacyRequired || !!DEV?.DEV_SHOW_AD_PRIVACY,
        onOpen: handleOpenAdPrivacy,
      }}
      deleteAll={{
        open: deleteOpen,
        onAsk: () => setDeleteOpen(true),
        onOpenChange: setDeleteOpen,
        onConfirm: handleConfirmDeleteAll,
      }}
    />
  );
};

export default SettingsLogic;
