import { useEffect, useState } from "react";
import SettingsScreen from "./settings.screen";
import { useTranslation } from "../../hooks/useTranslation";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";

const NICKNAME_KEY = "@subhub_nickname";

const SettingsLogic = () => {
  const [nickname, setNickname] = useState("");
  const [tempNickname, setTempNickname] = useState("");
  const [modalVisible, setModalVisible] = useState(false);

  const { t } = useTranslation();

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
    />
  );
};

export default SettingsLogic;
