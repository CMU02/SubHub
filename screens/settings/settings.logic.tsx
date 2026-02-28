import { useEffect, useState } from "react";
import { Alert } from "react-native";
import SettingsScreen from "./settings.screen";
import { useTranslation } from "../../hooks/useTranslation";
import { useAIPhotoStore } from "../../stores/useAIPhotoStore";
import { useSettingsStore } from "../../stores/useSettingsStore";
import { useTheme, ThemePreference } from "../../context/ThemeProvider";

const SettingsLogic = () => {
  const [tempNickname, setTempNickname] = useState("");
  const [modalVisible, setModalVisible] = useState(false);

  const { t } = useTranslation();

  // 테마 Context 사용
  const { themePreference, setThemePreference } = useTheme();

  // 닉네임 Zustand store 사용
  const { nickname, loadNickname, saveNickname } = useSettingsStore();

  // AI 촬영 Zustand store 사용
  const {
    count,
    maxCount,
    incrementCount,
    canWatchAd,
    dailyAdCount,
    maxDailyAdCount,
    isAdLoaded,
    isAdLoading,
    showAd,
  } = useAIPhotoStore();

  // 테마 변경 핸들러
  const handleThemeChange = (preference: ThemePreference) => {
    setThemePreference(preference);
  };

  // 광고 시청 핸들러
  const handleWatchAd = async () => {
    if (!canWatchAd) {
      Alert.alert(t("common.info"), t("aiPhoto.dailyAdLimitReached"));
      return;
    }

    if (!isAdLoaded) {
      Alert.alert(t("common.error"), t("aiPhoto.adLoadingError"));
      return;
    }

    await showAd(() => {
      incrementCount();
      Alert.alert(t("common.success"), t("aiPhoto.adRewardReceived"));
    });
  };

  // 모달 열기
  const handleOpenModal = () => {
    setTempNickname(nickname);
    setModalVisible(true);
  };

  // 모달 닫기
  const handleCloseModal = () => {
    setModalVisible(false);
  };

  const handleTempNickname = (text: string) => {
    setTempNickname(text);
  };

  // 닉네임 저장
  const handleSaveNickname = async () => {
    try {
      await saveNickname(tempNickname);
      setModalVisible(false);
      Alert.alert(t("common.success"), t("settings.nicknameUpdated"));
    } catch (error) {
      console.error("닉네임 저장 오류:", error);
      Alert.alert(t("common.error"), t("errors.generic"));
    }
  };

  // 닉네임 불러오기
  useEffect(() => {
    loadNickname();
  }, [loadNickname]);

  return (
    <SettingsScreen
      handleCloseModal={handleCloseModal}
      handleOpenModal={handleOpenModal}
      handleSaveNickname={handleSaveNickname}
      handleTempNickname={handleTempNickname}
      modalVisible={modalVisible}
      nickname={nickname}
      tempNickname={tempNickname}
      aiPhotoCount={count}
      aiPhotoMaxCount={maxCount}
      isAdLoaded={isAdLoaded}
      isAdLoading={isAdLoading}
      onWatchAd={handleWatchAd}
      canWatchAd={canWatchAd}
      dailyAdCount={dailyAdCount}
      maxDailyAdCount={maxDailyAdCount}
      themePreference={themePreference}
      onThemeChange={handleThemeChange}
    />
  );
};

export default SettingsLogic;
