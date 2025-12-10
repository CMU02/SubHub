import {
  Text,
  View,
  ScrollView,
  TextInput,
  Alert,
  Modal,
  TouchableOpacity,
  Pressable,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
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
import { _spacing, _borderRadius } from "../utils/responsive";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";

// 화면 크기 가져오기
const { width: WIDTH } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _containerPadding = _spacing * 1.67; // 20px → 반응형
const _sectionMarginTop = _spacing * 1.67; // 20px → 반응형
const _sectionTitleMarginBottom = _spacing; // 12px → 반응형
const _menuButtonPadding = _spacing * 1.33; // 16px → 반응형
const _menuButtonBorderRadius = _borderRadius * 0.75; // 12px → 반응형
const _modalBorderRadius = _borderRadius * 1.5; // 24px → 반응형
const _modalPadding = _spacing * 2; // 24px → 반응형
const _handleBarWidth = WIDTH * 0.1; // 40px → 반응형
const _inputPadding = _spacing * 1.33; // 16px → 반응형
const _inputBorderRadius = _borderRadius * 0.75; // 12px → 반응형

const NICKNAME_KEY = "@subhub_nickname";

const Container = styled(ScrollView)`
  flex: 1;
  padding: ${_containerPadding}px;
`;

const Section = styled(Animated.View)`
  margin-top: ${_sectionMarginTop}px;
`;

const SectionTitle = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
  margin-bottom: ${_sectionTitleMarginBottom}px;
  opacity: 0.6;
`;

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const MenuButton = styled(AnimatedTouchable)<{ theme: any }>`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: ${_menuButtonPadding}px;
  border-radius: ${_menuButtonBorderRadius}px;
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
  border-top-left-radius: ${_modalBorderRadius}px;
  border-top-right-radius: ${_modalBorderRadius}px;
  padding: ${_modalPadding}px;
  padding-bottom: 40px;
`;

const HandleBar = styled(View)`
  width: ${_handleBarWidth}px;
  height: 4px;
  background-color: rgba(128, 128, 128, 0.3);
  border-radius: 2px;
  align-self: center;
  margin-bottom: ${_sectionMarginTop}px;
`;

const ModalTitle = styled(Text)`
  font-size: 20px;
  font-family: "Paperlogy-SemiBold";
  margin-bottom: ${_sectionMarginTop}px;
`;

const ModalInput = styled(TextInput)<{ theme: any }>`
  font-size: 17px;
  font-family: "Paperlogy-Regular";
  border-radius: ${_inputBorderRadius}px;
  padding: ${_inputPadding}px;
  margin-bottom: ${_modalPadding}px;
  min-height: 52px;
`;

const ModalButtonContainer = styled(View)`
  flex-direction: row;
  gap: 10px;
`;

const ModalButton = styled(TouchableOpacity)`
  flex: 1;
  padding: ${_inputPadding}px ${_spacing}px;
  border-radius: ${_inputBorderRadius}px;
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
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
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

      {/* 정보 섹션 */}
      <Section entering={FadeIn.duration(400).delay(150)}>
        <SectionTitle style={{ color: theme.textSecondary }}>
          {t("settings.about")}
        </SectionTitle>
        <MenuButton
          theme={theme}
          style={[menuAnimatedStyle, { backgroundColor: theme.surface }]}
          onPress={() => navigation.navigate("PrivacyPolicy")}
          onPressIn={handleMenuPressIn}
          onPressOut={handleMenuPressOut}
          activeOpacity={1}
        >
          <MenuButtonContent>
            <Ionicons name="shield-outline" size={24} color={theme.text} />
            <MenuText style={{ color: theme.text }}>
              {t("settings.privacyPolicy")}
            </MenuText>
          </MenuButtonContent>
          <Ionicons name="chevron-forward" size={20} color={theme.muted} />
        </MenuButton>
      </Section>

      {/* 닉네임 변경 바텀시트 */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={handleCloseModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <ModalOverlay onPress={handleCloseModal}>
            <Pressable onPress={(e) => e.stopPropagation()}>
              <ModalContainer
                theme={theme}
                style={{ backgroundColor: theme.bg }}
              >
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
        </KeyboardAvoidingView>
      </Modal>
    </Container>
  );
}
