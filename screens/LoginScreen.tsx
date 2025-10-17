import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { useAuth } from "../context/AuthProvider";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";

// 네비게이션 타입 정의 (임시 - 7.1에서 AuthStack 생성 시 업데이트 예정)
type AuthStackList = {
  Login: undefined;
  SignUp: undefined;
};

type LoginScreenNavigationProp = NativeStackNavigationProp<
  AuthStackList,
  "Login"
>;

const Container = styled(View)`
  flex: 1;
`;

const ScrollContainer = styled(ScrollView)`
  flex: 1;
`;

const ContentWrapper = styled(View)`
  flex: 1;
  justify-content: center;
  padding: 24px;
`;

const Title = styled(Text)`
  font-size: 32px;
  font-family: "Paperlogy-Bold";
  margin-bottom: 8px;
`;

const Subtitle = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Regular";
  margin-bottom: 40px;
`;

const InputContainer = styled(View)`
  margin-bottom: 16px;
`;

const InputLabel = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Medium";
  margin-bottom: 8px;
`;

const Input = styled(TextInput)`
  height: 52px;
  border-radius: 12px;
  padding: 0 16px;
  font-size: 16px;
  font-family: "Paperlogy-Regular";
`;

const ErrorText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  margin-top: 8px;
  margin-bottom: 8px;
`;

const LoginButton = styled(TouchableOpacity)`
  height: 52px;
  border-radius: 12px;
  justify-content: center;
  align-items: center;
  margin-top: 8px;
`;

const LoginButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
`;

const DividerContainer = styled(View)`
  flex-direction: row;
  align-items: center;
  margin: 24px 0;
`;

const DividerLine = styled(View)`
  flex: 1;
  height: 1px;
`;

const DividerText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  margin: 0 16px;
`;

const GoogleButton = styled(TouchableOpacity)`
  height: 52px;
  border-radius: 12px;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  border-width: 1px;
`;

const GoogleButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Medium";
  margin-left: 12px;
`;

const SignUpContainer = styled(View)`
  flex-direction: row;
  justify-content: center;
  align-items: center;
  margin-top: 24px;
`;

const SignUpText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
`;

const SignUpLink = styled(TouchableOpacity)`
  margin-left: 4px;
`;

const SignUpLinkText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-SemiBold";
`;

export default function LoginScreen() {
  const theme = useColors();
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const { signIn, signInWithGoogle } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 이메일 형식 검증 (Requirement 3.2)
  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // 입력 검증 (Requirement 3.2)
  const validateInputs = (): string | null => {
    if (!email.trim()) {
      return "이메일을 입력해주세요";
    }
    if (!isValidEmail(email)) {
      return "유효한 이메일 주소를 입력해주세요";
    }
    if (!password) {
      return "비밀번호를 입력해주세요";
    }
    if (password.length < 6) {
      return "비밀번호는 최소 6자 이상이어야 합니다";
    }
    return null;
  };

  // 로그인 처리 (Requirements: 3.2, 3.3)
  const handleLogin = async () => {
    // 입력 검증
    const validationError = validateInputs();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setLoading(true);

    try {
      // AuthContext의 signIn 메서드 호출
      const response = await signIn(email, password);

      if (!response.success) {
        // 오류 메시지 표시 (Requirement 3.3)
        setError(response.error || "로그인에 실패했습니다");
      }
      // 로그인 성공 시 Home 화면으로 네비게이션은 AppNaviContainer에서 자동 처리됨
    } catch (err) {
      console.error("로그인 오류:", err);
      setError("로그인 중 오류가 발생했습니다");
    } finally {
      setLoading(false);
    }
  };

  // Google SSO 로그인 처리 (Requirements: 4.3, 4.4)
  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);

    try {
      // AuthContext의 signInWithGoogle 메서드 호출
      const response = await signInWithGoogle();

      if (!response.success) {
        setError(response.error || "Google 로그인에 실패했습니다");
      }
      // 로그인 성공 시 Home 화면으로 네비게이션은 AppNaviContainer에서 자동 처리됨
    } catch (err) {
      console.error("Google SSO 오류:", err);
      setError("Google 로그인 중 오류가 발생했습니다");
    } finally {
      setLoading(false);
    }
  };

  // 회원가입 화면으로 이동
  const handleSignUpPress = () => {
    navigation.navigate("SignUp");
  };

  return (
    <Container style={{ backgroundColor: theme.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollContainer
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <ContentWrapper>
            <Title style={{ color: theme.text }}>로그인</Title>
            <Subtitle style={{ color: theme.textSecondary }}>
              구독 관리를 시작하세요
            </Subtitle>

            {error && (
              <ErrorText style={{ color: theme.error }}>{error}</ErrorText>
            )}

            <InputContainer>
              <InputLabel style={{ color: theme.text }}>이메일</InputLabel>
              <Input
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderWidth: 1,
                  color: theme.text,
                }}
                placeholder="이메일을 입력하세요"
                placeholderTextColor={theme.muted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
            </InputContainer>

            <InputContainer>
              <InputLabel style={{ color: theme.text }}>비밀번호</InputLabel>
              <Input
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderWidth: 1,
                  color: theme.text,
                }}
                placeholder="비밀번호를 입력하세요"
                placeholderTextColor={theme.muted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
            </InputContainer>

            <LoginButton
              style={{ backgroundColor: theme.primary }}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={theme.primaryFg} />
              ) : (
                <LoginButtonText style={{ color: theme.primaryFg }}>
                  로그인
                </LoginButtonText>
              )}
            </LoginButton>

            <DividerContainer>
              <DividerLine style={{ backgroundColor: theme.border }} />
              <DividerText style={{ color: theme.muted }}>또는</DividerText>
              <DividerLine style={{ backgroundColor: theme.border }} />
            </DividerContainer>

            <GoogleButton
              style={{ borderColor: theme.border }}
              onPress={handleGoogleSignIn}
              disabled={loading}
            >
              <Ionicons name="logo-google" size={20} color={theme.text} />
              <GoogleButtonText style={{ color: theme.text }}>
                Sign in with Google
              </GoogleButtonText>
            </GoogleButton>

            <SignUpContainer>
              <SignUpText style={{ color: theme.textSecondary }}>
                계정이 없으신가요?
              </SignUpText>
              <SignUpLink onPress={handleSignUpPress} disabled={loading}>
                <SignUpLinkText style={{ color: theme.primary }}>
                  회원가입
                </SignUpLinkText>
              </SignUpLink>
            </SignUpContainer>
          </ContentWrapper>
        </ScrollContainer>
      </KeyboardAvoidingView>
    </Container>
  );
}
