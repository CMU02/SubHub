import { useEffect, useState } from "react";
import SettingsScreen from "./settings.screen";
import { useTranslation } from "../../hooks/useTranslation";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import { supabase } from "../../utils/supabase/supabase";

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

  /**
   * 로그아웃 처리
   */
  const handleLogout = () => {
    Alert.alert(t("settings.logout"), "정말 로그아웃 하시겠습니까?", [
      {
        text: t("common.cancel"),
        style: "cancel",
      },
      {
        text: t("settings.logout"),
        style: "destructive",
        onPress: async () => {
          try {
            const { error } = await supabase.auth.signOut();
            if (error) {
              throw error;
            }
            // 로그아웃 성공 - AppNaviContainer에서 세션 변경 감지하여 AuthStack으로 전환
          } catch (error: any) {
            console.error("로그아웃 오류:", error);
            Alert.alert(
              t("common.error"),
              error?.message || "로그아웃에 실패했습니다."
            );
          }
        },
      },
    ]);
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
      handleLogout={handleLogout}
      modalVisible={modalVisible}
      nickname={nickname}
      tempNickname={tempNickname}
    />
  );
};

export default SettingsLogic;
