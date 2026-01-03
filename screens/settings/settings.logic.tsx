import { useEffect, useState } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import SettingsScreen from "./settings.screen";
import { useTranslation } from "../../hooks/useTranslation";
import { useAIPhotoCount } from "../../hooks/useAIPhotoCount";
import { useRewardedInterstitialAd } from "../../hooks/useRewardedInterstitialAd";

const NICKNAME_KEY = "@subhub_nickname";

const SettingsLogic = () => {
  const [nickname, setNickname] = useState("");
  const [tempNickname, setTempNickname] = useState("");
  const [modalVisible, setModalVisible] = useState(false);

  const { t } = useTranslation();

  // AI 촬영 횟수 관리
  const {
    count,
    maxCount,
    incrementCount,
    canWatchAd,
    dailyAdCount,
    maxDailyAdCount,
  } = useAIPhotoCount();

  // 보상형 전면 광고
  const {
    isLoaded: isAdLoaded,
    isLoading: isAdLoading,
    showAd,
  } = useRewardedInterstitialAd(() => {
    incrementCount();
    Alert.alert(t("common.success"), t("aiPhoto.adRewardReceived"));
  });

  // 광고 시청 핸들러
  const handleWatchAd = async () => {
    if (!canWatchAd) {
      Alert.alert(t("common.info"), "오늘 광고 시청 횟수를 모두 사용했습니다.");
      return;
    }

    if (!isAdLoaded) {
      Alert.alert(t("common.error"), t("aiPhoto.adLoadingError"));
      return;
    }
    await showAd();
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
      await AsyncStorage.setItem(NICKNAME_KEY, tempNickname);
      setNickname(tempNickname);
      setModalVisible(false);
      Alert.alert(t("common.success"), t("settings.nicknameUpdated"));
    } catch (error) {
      console.error("닉네임 저장 오류:", error);
      Alert.alert(t("common.error"), t("errors.generic"));
    }
  };

  // 닉네임 불러오기
  useEffect(() => {
    const loadNickname = async () => {
      try {
        const savedNickname = await AsyncStorage.getItem(NICKNAME_KEY);
        if (savedNickname) {
          setNickname(savedNickname);
        }
      } catch (error) {
        console.error("닉네임 불러오기 오류:", error);
      }
    };

    loadNickname();
  }, []);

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
    />
  );
};

export default SettingsLogic;
