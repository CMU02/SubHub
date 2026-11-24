import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import { useRef } from "react";
import { _borderRadius, _spacing } from "../../utils/responsive";
import { styled } from "styled-components";
import { useTranslation } from "../../hooks/useTranslation";
import { SettingsScreenProps } from "../../types/screens/settings";
import {
  User,
  ChevronRight,
  Shield,
  ShieldCheck,
  Camera,
  Play,
  Sun,
  Moon,
  Smartphone,
} from "lucide-react-native";
import LanguageSelector from "../../components/LanguageSelector";
import { useNavigation } from "@react-navigation/native";
import type { SettingsStackList, TabStackNavigationProp } from "../../navigations/types";
import { useBottomContentPadding } from "../../navigations/tabBarInset";
import { useColors } from "../../context/ThemeProvider";
import { ThemePreference } from "../../context/ThemeProvider";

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

const Container = styled(ScrollView)<{ backgroundColor: string }>`
  flex: 1;
  background-color: ${(props) => props.backgroundColor};
  padding: ${_containerPadding}px;
`;

const Section = styled(View)`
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

// AI 촬영 횟수 섹션 스타일
const AIPhotoCard = styled(View)<{ theme: any }>`
  padding: ${_menuButtonPadding}px;
  border-radius: ${_menuButtonBorderRadius}px;
  background-color: ${(props) => props.theme.surface};
`;

const AIPhotoHeader = styled(View)`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: ${_spacing}px;
`;

const AIPhotoInfo = styled(View)`
  flex-direction: row;
  align-items: center;
  gap: 12px;
  flex: 1;
  margin-right: 12px;
`;

const AIPhotoCount = styled(Text)`
  font-size: 24px;
  font-family: "Paperlogy-Bold";
`;

const AIPhotoLabel = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
`;

const WeeklyResetInfo = styled(Text)`
  font-size: 11px;
  font-family: "Paperlogy-Regular";
  margin-top: 4px;
  margin-bottom: ${_spacing}px;
`;

const WatchAdButton = styled(TouchableOpacity)<{ theme: any }>`
  flex-direction: row;
  align-items: center;
  justify-content: center;
  padding: ${_spacing}px;
  border-radius: ${_inputBorderRadius}px;
  background-color: ${(props) => props.theme.primary};
  gap: 8px;
`;

const WatchAdButtonText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-SemiBold";
  color: #ffffff;
`;

const AdLimitInfo = styled(View)<{ theme: any }>`
  background-color: ${(props) => props.theme.surface};
  border-radius: ${_inputBorderRadius}px;
  padding: ${_spacing * 0.75}px ${_spacing}px;
  border-width: 1px;
  border-color: ${(props) => props.theme.border};
  align-items: center;
  flex-shrink: 0;
`;

const AdLimitText = styled(Text)<{ theme: any }>`
  font-family: Paperlogy-Medium;
  font-size: 13px;
  color: ${(props) => props.theme.textSecondary};
  text-align: center;
`;

const AdLimitCount = styled(Text)<{ theme: any }>`
  font-family: Paperlogy-Bold;
  font-size: 15px;
  color: ${(props) => props.theme.primary};
  text-align: center;
  margin-top: 2px;
`;

// 테마 선택 스타일
const ThemeOptionsContainer = styled(View)<{ theme: any }>`
  flex-direction: row;
  background-color: ${(props) => props.theme.surface};
  border-radius: ${_menuButtonBorderRadius}px;
  padding: 4px;
`;

const ThemeOption = styled(TouchableOpacity)<{
  isSelected: boolean;
  theme: any;
}>`
  flex: 1;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  padding: ${_spacing}px;
  border-radius: ${_menuButtonBorderRadius - 4}px;
  background-color: ${(props) =>
    props.isSelected ? props.theme.primary : "transparent"};
  gap: 6px;
`;

const ThemeOptionText = styled(Text)<{ isSelected: boolean; theme: any }>`
  font-size: 14px;
  font-family: Paperlogy-Medium;
  color: ${(props) => (props.isSelected ? "#FFFFFF" : props.theme.text)};
`;

const SettingsScreen = ({
  handleCloseModal,
  handleOpenModal,
  handleSaveNickname,
  modalVisible,
  nickname,
  tempNickname,
  handleTempNickname,
  aiPhotoCount,
  aiPhotoMaxCount,
  isAdLoaded,
  isAdLoading,
  onWatchAd,
  canWatchAd,
  dailyAdCount,
  maxDailyAdCount,
  themePreference,
  onThemeChange,
  showAdPrivacyOptions,
  onOpenAdPrivacyOptions,
}: SettingsScreenProps) => {
  const theme = useColors();
  const { t } = useTranslation();
  const navigation = useNavigation<TabStackNavigationProp<SettingsStackList, "SettingsRoot">>();
  // 화면이 하단 탭 바 아래까지 그려지므로 그만큼 비움 (맨 아래 개인정보 처리방침 행이 탭 바에 가리지 않게)
  const bottomPadding = useBottomContentPadding(_spacing * 3);

  // 메뉴 버튼 터치 애니메이션 (부드럽게)
  const menuScale = useRef(new Animated.Value(1)).current;

  const handleMenuPressIn = () => {
    Animated.spring(menuScale, {
      toValue: 0.98,
      damping: 20,
      stiffness: 300,
      useNativeDriver: true,
    }).start();
  };

  const handleMenuPressOut = () => {
    Animated.spring(menuScale, {
      toValue: 1,
      damping: 20,
      stiffness: 300,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Container
      backgroundColor={theme.bg}
      contentContainerStyle={{ paddingBottom: bottomPadding }}
    >
      {/* 프로필 섹션 */}
      <Section>
        <SectionTitle style={{ color: theme.textSecondary }}>
          {t("settings.profile")}
        </SectionTitle>
        <MenuButton
          theme={theme}
          style={[
            { transform: [{ scale: menuScale }] },
            { backgroundColor: theme.surface },
          ]}
          onPress={handleOpenModal}
          onPressIn={handleMenuPressIn}
          onPressOut={handleMenuPressOut}
          activeOpacity={1}
        >
          <MenuButtonContent>
            <User size={24} color={theme.text} />
            <View>
              <MenuText style={{ color: theme.textSecondary }}>
                {t("settings.nickname")}
              </MenuText>
              <NicknameText style={{ color: theme.text }}>
                {nickname || t("settings.nicknamePlaceholder")}
              </NicknameText>
            </View>
          </MenuButtonContent>
          <ChevronRight size={20} color={theme.muted} />
        </MenuButton>
      </Section>

      {/* 언어 설정 섹션 */}
      <Section>
        <SectionTitle style={{ color: theme.textSecondary }}>
          {t("settings.language")}
        </SectionTitle>
        <LanguageSelector />
      </Section>

      {/* 테마 설정 섹션 */}
      <Section>
        <SectionTitle style={{ color: theme.textSecondary }}>
          {t("settings.theme")}
        </SectionTitle>
        <ThemeOptionsContainer theme={theme}>
          <ThemeOption
            theme={theme}
            isSelected={themePreference === "light"}
            onPress={() => onThemeChange("light")}
            activeOpacity={0.7}
          >
            <Sun
              size={18}
              color={themePreference === "light" ? "#FFFFFF" : theme.text}
            />
            <ThemeOptionText
              theme={theme}
              isSelected={themePreference === "light"}
            >
              {t("settings.themeLight")}
            </ThemeOptionText>
          </ThemeOption>
          <ThemeOption
            theme={theme}
            isSelected={themePreference === "dark"}
            onPress={() => onThemeChange("dark")}
            activeOpacity={0.7}
          >
            <Moon
              size={18}
              color={themePreference === "dark" ? "#FFFFFF" : theme.text}
            />
            <ThemeOptionText
              theme={theme}
              isSelected={themePreference === "dark"}
            >
              {t("settings.themeDark")}
            </ThemeOptionText>
          </ThemeOption>
          <ThemeOption
            theme={theme}
            isSelected={themePreference === "system"}
            onPress={() => onThemeChange("system")}
            activeOpacity={0.7}
          >
            <Smartphone
              size={18}
              color={themePreference === "system" ? "#FFFFFF" : theme.text}
            />
            <ThemeOptionText
              theme={theme}
              isSelected={themePreference === "system"}
            >
              {t("settings.themeSystem")}
            </ThemeOptionText>
          </ThemeOption>
        </ThemeOptionsContainer>
      </Section>

      {/* AI 촬영 횟수 섹션 */}
      <Section>
        <SectionTitle style={{ color: theme.textSecondary }}>
          {t("aiPhoto.remainingCount")}
        </SectionTitle>
        <AIPhotoCard theme={theme}>
          <AIPhotoHeader>
            <AIPhotoInfo>
              <Camera size={24} color={theme.primary} />
              <View>
                <AIPhotoCount style={{ color: theme.text }}>
                  {aiPhotoCount} / {aiPhotoMaxCount}
                </AIPhotoCount>
                <AIPhotoLabel style={{ color: theme.textSecondary }}>
                  {t("aiPhoto.remainingCount")}
                </AIPhotoLabel>
              </View>
            </AIPhotoInfo>

            {/* 일일 광고 시청 제한 정보를 헤더 우측에 배치 */}
            <AdLimitInfo theme={theme}>
              <AdLimitText theme={theme}>
                {t("aiPhoto.dailyAdRemaining")}
              </AdLimitText>
              <AdLimitCount theme={theme}>
                {maxDailyAdCount - dailyAdCount} / {maxDailyAdCount}
              </AdLimitCount>
            </AdLimitInfo>
          </AIPhotoHeader>

          <WeeklyResetInfo style={{ color: theme.muted }}>
            {t("aiPhoto.weeklyResetInfo")}
          </WeeklyResetInfo>

          <WatchAdButton
            theme={theme}
            onPress={onWatchAd}
            disabled={isAdLoading || !isAdLoaded || !canWatchAd}
            activeOpacity={0.8}
            style={{ opacity: isAdLoaded && canWatchAd ? 1 : 0.6 }}
          >
            {isAdLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
                <WatchAdButtonText>
                  {canWatchAd
                    ? t("aiPhoto.watchAd")
                    : t("aiPhoto.dailyAdComplete")}
                </WatchAdButtonText>
              </>
            )}
          </WatchAdButton>
        </AIPhotoCard>
      </Section>

      {/* 정보 섹션 */}
      <Section>
        <SectionTitle style={{ color: theme.textSecondary }}>
          {t("settings.about")}
        </SectionTitle>
        <MenuButton
          theme={theme}
          style={[
            { transform: [{ scale: menuScale }] },
            { backgroundColor: theme.surface },
          ]}
          onPress={() => navigation.navigate("PrivacyPolicy")}
          onPressIn={handleMenuPressIn}
          onPressOut={handleMenuPressOut}
          activeOpacity={1}
        >
          <MenuButtonContent>
            <Shield size={24} color={theme.text} />
            <MenuText style={{ color: theme.text }}>
              {t("settings.privacyPolicy")}
            </MenuText>
          </MenuButtonContent>
          <ChevronRight size={20} color={theme.muted} />
        </MenuButton>
        {showAdPrivacyOptions && (
          <MenuButton
            theme={theme}
            style={[
              { transform: [{ scale: menuScale }] },
              { backgroundColor: theme.surface, marginTop: _spacing * 0.67 },
            ]}
            onPress={onOpenAdPrivacyOptions}
            onPressIn={handleMenuPressIn}
            onPressOut={handleMenuPressOut}
            activeOpacity={1}
          >
            <MenuButtonContent>
              <ShieldCheck size={24} color={theme.text} />
              <MenuText style={{ color: theme.text }}>
                {t("settings.adPrivacyOptions")}
              </MenuText>
            </MenuButtonContent>
            <ChevronRight size={20} color={theme.muted} />
          </MenuButton>
        )}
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
                  onChangeText={handleTempNickname}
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
};

export default SettingsScreen;
