import {
  Text,
  View,
  ScrollView,
  TextInput,
  Alert,
  Modal,
  TouchableOpacity,
  Pressable,
} from "react-native";
import { useState, useEffect } from "react";
import styled from "styled-components";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { useColors } from "../context/ThemeProvider";
import { useTranslation } from "../hooks/useTranslation";
import LanguageSelector from "../components/LanguageSelector";
import { Ionicons } from "@expo/vector-icons";

const NICKNAME_KEY = "@subhub_nickname";

const Container = styled(ScrollView)`
  flex: 1;
  padding: 20px;
`;

const Section = styled(Animated.View)`
  margin-top: 20px;
`;

const SectionTitle = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
  margin-bottom: 12px;
  opacity: 0.6;
`;

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const MenuButton = styled(AnimatedTouchable)<{ theme: any }>`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-radius: 12px;
`;

const MenuButtonContent = styled(View)`
  flex-direction: row;
  align-items: center;
  gap: 12px;
`;

const MenuText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Regular";
`;

const NicknameText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Medium";
`;

// 바텀시트 스타일
const ModalOverlay = styled(Pressable)`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: flex-end;
`;

const ModalContainer = styled(View)<{ theme: any }>`
  width: 100%;
  border-top-left-radius: 24px;
  border-top-right-radius: 24px;
  padding: 24px;
  padding-bottom: 40px;
`;

const HandleBar = styled(View)`
  width: 40px;
  height: 4px;
  background-color: rgba(128, 128, 128, 0.3);
  border-radius: 2px;
  align-self: center;
  margin-bottom: 20px;
`;

const ModalTitle = styled(Text)`
  font-size: 20px;
  font-family: "Paperlogy-SemiBold";
  margin-bottom: 20px;
`;

const ModalInput = styled(TextInput)<{ theme: any }>`
  font-size: 17px;
  font-family: "Paperlogy-Regular";
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 24px;
  min-height: 52px;
`;

const ModalButtonContainer = styled(View)`
  flex-direction: row;
  gap: 10px;
`;

const ModalButton = styled(TouchableOpacity)`
  flex: 1;
  padding: 16px 12px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
  min-height: 52px;
`;

const ModalButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
`;

export default function Settings() {
  const theme = useColors();
  const { t } = useTranslation();
  const [nickname, setNickname] = useState("");
  const [tempNickname, setTempNickname] = useState("");
  const [modalVisible, setModalVisible] = useState(false);

  // 메뉴 버튼 터치 애니메이션 (부드럽게)
  const menuScale = useSharedValue(1);

  const menuAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: menuScale.value }],
  }));

  const handleMenuPressIn = () => {
    menuScale.value = withSpring(0.98, { damping: 20, stiffness: 300 });
  };

  const handleMenuPressOut = () => {
    menuScale.value = withSpring(1, { damping: 20, stiffness: 300 });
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

  // 모달 열기
  const handleOpenModal = () => {
    setTempNickname(nickname);
    setModalVisible(true);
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

  // 모달 닫기
  const handleCloseModal = () => {
    setModalVisible(false);
  };

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      {/* 프로필 섹션 */}
      <Section entering={FadeIn.duration(400).delay(50)}>
        <SectionTitle style={{ color: theme.textSecondary }}>
          {t("settings.profile")}
        </SectionTitle>
        <MenuButton
          theme={theme}
          style={[menuAnimatedStyle, { backgroundColor: theme.surface }]}
          onPress={handleOpenModal}
          onPressIn={handleMenuPressIn}
          onPressOut={handleMenuPressOut}
          activeOpacity={1}
        >
          <MenuButtonContent>
            <Ionicons name="person-outline" size={24} color={theme.text} />
            <View>
              <MenuText style={{ color: theme.textSecondary }}>
                {t("settings.nickname")}
              </MenuText>
              <NicknameText style={{ color: theme.text }}>
                {nickname || t("settings.nicknamePlaceholder")}
              </NicknameText>
            </View>
          </MenuButtonContent>
          <Ionicons name="chevron-forward" size={20} color={theme.muted} />
        </MenuButton>
      </Section>

      {/* 언어 설정 섹션 */}
      <Section entering={FadeIn.duration(400).delay(100)}>
        <SectionTitle style={{ color: theme.textSecondary }}>
          {t("settings.language")}
        </SectionTitle>
        <LanguageSelector />
      </Section>

      {/* 닉네임 변경 바텀시트 */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={handleCloseModal}
      >
        <ModalOverlay onPress={handleCloseModal}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <ModalContainer theme={theme} style={{ backgroundColor: theme.bg }}>
              <HandleBar />
              <ModalTitle style={{ color: theme.text }}>
                {t("settings.nickname")}
              </ModalTitle>
              <ModalInput
                theme={theme}
                style={{
                  backgroundColor: theme.surface,
                  color: theme.text,
                }}
                value={tempNickname}
                onChangeText={setTempNickname}
                placeholder={t("settings.nicknamePlaceholder")}
                placeholderTextColor={theme.muted}
                maxLength={20}
                autoFocus
              />
              <ModalButtonContainer>
                <ModalButton
                  style={{ backgroundColor: theme.surface }}
                  onPress={handleCloseModal}
                >
                  <ModalButtonText style={{ color: theme.text }}>
                    {t("common.cancel")}
                  </ModalButtonText>
                </ModalButton>
                <ModalButton
                  style={{ backgroundColor: theme.primary }}
                  onPress={handleSaveNickname}
                >
                  <ModalButtonText style={{ color: "#FFFFFF" }}>
                    {t("common.save")}
                  </ModalButtonText>
                </ModalButton>
              </ModalButtonContainer>
            </ModalContainer>
          </Pressable>
        </ModalOverlay>
      </Modal>
    </Container>
  );
}
