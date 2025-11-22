import { Alert, Text, TouchableOpacity, View, ScrollView } from "react-native";
import styled from "styled-components";
import { useAuth } from "../context/AuthProvider";
import { useColors } from "../context/ThemeProvider";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";
import { useTranslation } from "../hooks/useTranslation";
import LanguageSelector from "../components/LanguageSelector";

const Container = styled(ScrollView)`
  flex: 1;
  padding: 20px;
`;

const Section = styled(View)`
  margin-top: 20px;
`;

const SectionTitle = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
  margin-bottom: 12px;
  opacity: 0.6;
`;

const MenuButton = styled(TouchableOpacity)`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-radius: 12px;
  margin-bottom: 8px;
`;

const MenuButtonContent = styled(View)`
  flex-direction: row;
  align-items: center;
  gap: 12px;
`;

const MenuText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Medium";
`;

const LogoutButton = styled(TouchableOpacity)`
  flex-direction: row;
  align-items: center;
  padding: 16px;
  border-radius: 12px;
  gap: 12px;
`;

const LogoutText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Medium";
`;

export default function Settings() {
  const { signOut, deleteAccount } = useAuth();
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();
  const { t } = useTranslation();

  // 계정 삭제 확인 다이얼로그 표시 (스토어 심사 필수 요구사항)
  const handleDeleteAccount = () => {
    Alert.alert(
      t("settings.deleteAccountConfirmTitle"),
      t("settings.deleteAccountConfirmMessage"),
      [
        {
          text: t("common.cancel"),
          style: "cancel",
        },
        {
          text: t("settings.deleteAccount"),
          style: "destructive",
          onPress: async () => {
            try {
              const result = await deleteAccount();
              if (result.success) {
                Alert.alert(
                  t("common.success"),
                  t("settings.deleteAccountSuccess")
                );
                // 계정 삭제 성공 시 LoginScreen으로 이동은 AppNaviContainer에서 자동 처리됨
              } else {
                Alert.alert(
                  t("common.error"),
                  result.error || t("settings.deleteAccountError")
                );
              }
            } catch (error) {
              console.error("계정 삭제 오류:", error);
              Alert.alert(t("common.error"), t("settings.deleteAccountError"));
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  // 로그아웃 확인 다이얼로그 표시 (Requirement 5.4)
  const handleLogout = () => {
    Alert.alert(
      t("settings.logout"),
      t("common.confirm"),
      [
        {
          text: t("common.cancel"),
          style: "cancel",
        },
        {
          text: t("settings.logout"),
          style: "destructive",
          onPress: async () => {
            try {
              // AuthContext.signOut() 호출 (Requirement 5.4)
              await signOut();
              // 로그아웃 성공 시 LoginScreen으로 이동은 AppNaviContainer에서 자동 처리됨
            } catch (error) {
              console.error("로그아웃 오류:", error);
              Alert.alert(t("common.error"), t("errors.generic"));
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      {/* 언어 설정 섹션 (Requirement 3.1) */}
      <Section>
        <SectionTitle style={{ color: theme.textSecondary }}>
          {t("settings.language")}
        </SectionTitle>
        <LanguageSelector />
      </Section>

      {/* 정책 및 약관 섹션 */}
      <Section>
        <SectionTitle style={{ color: theme.textSecondary }}>
          {t("settings.about")}
        </SectionTitle>
        <MenuButton
          style={{ backgroundColor: theme.surface }}
          onPress={() => navigation.navigate("PrivacyPolicy")}
        >
          <MenuButtonContent>
            <Ionicons
              name="shield-checkmark-outline"
              size={24}
              color={theme.text}
            />
            <MenuText style={{ color: theme.text }}>
              {t("auth.loginScreen.privacyPolicy")}
            </MenuText>
          </MenuButtonContent>
          <Ionicons name="chevron-forward" size={20} color={theme.muted} />
        </MenuButton>
        <MenuButton
          style={{ backgroundColor: theme.surface }}
          onPress={() => navigation.navigate("TermsOfService")}
        >
          <MenuButtonContent>
            <Ionicons
              name="document-text-outline"
              size={24}
              color={theme.text}
            />
            <MenuText style={{ color: theme.text }}>
              {t("auth.loginScreen.tos")}
            </MenuText>
          </MenuButtonContent>
          <Ionicons name="chevron-forward" size={20} color={theme.muted} />
        </MenuButton>
      </Section>

      {/* 계정 섹션 */}
      <Section>
        <SectionTitle style={{ color: theme.textSecondary }}>
          {t("settings.account")}
        </SectionTitle>
        <LogoutButton
          style={{ backgroundColor: theme.surface }}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={24} color={theme.error} />
          <LogoutText style={{ color: theme.error }}>
            {t("settings.logout")}
          </LogoutText>
        </LogoutButton>
        <LogoutButton
          style={{ backgroundColor: theme.surface, marginTop: 8 }}
          onPress={handleDeleteAccount}
        >
          <Ionicons name="trash-outline" size={24} color={theme.error} />
          <LogoutText style={{ color: theme.error }}>
            {t("settings.deleteAccount")}
          </LogoutText>
        </LogoutButton>
      </Section>
    </Container>
  );
}
