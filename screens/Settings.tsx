import { Alert, Text, TouchableOpacity, View, ScrollView } from "react-native";
import styled from "styled-components";
import { useAuth } from "../context/AuthProvider";
import { useColors } from "../context/ThemeProvider";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MainStackList } from "../navigations/MainStack";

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
  const { signOut } = useAuth();
  const theme = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackList>>();

  // 로그아웃 확인 다이얼로그 표시 (Requirement 5.4)
  const handleLogout = () => {
    Alert.alert(
      "로그아웃",
      "정말 로그아웃 하시겠습니까?",
      [
        {
          text: "취소",
          style: "cancel",
        },
        {
          text: "로그아웃",
          style: "destructive",
          onPress: async () => {
            try {
              // AuthContext.signOut() 호출 (Requirement 5.4)
              await signOut();
              // 로그아웃 성공 시 LoginScreen으로 이동은 AppNaviContainer에서 자동 처리됨
            } catch (error) {
              console.error("로그아웃 오류:", error);
              Alert.alert(
                "오류",
                "로그아웃에 실패했습니다. 다시 시도해주세요."
              );
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      {/* 정책 및 약관 섹션 */}
      <Section>
        <SectionTitle style={{ color: theme.textSecondary }}>
          정책 및 약관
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
            <MenuText style={{ color: theme.text }}>개인정보 처리방침</MenuText>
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
            <MenuText style={{ color: theme.text }}>이용약관</MenuText>
          </MenuButtonContent>
          <Ionicons name="chevron-forward" size={20} color={theme.muted} />
        </MenuButton>
      </Section>

      {/* 계정 섹션 */}
      <Section>
        <SectionTitle style={{ color: theme.textSecondary }}>계정</SectionTitle>
        <LogoutButton
          style={{ backgroundColor: theme.surface }}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={24} color={theme.error} />
          <LogoutText style={{ color: theme.error }}>로그아웃</LogoutText>
        </LogoutButton>
      </Section>
    </Container>
  );
}
