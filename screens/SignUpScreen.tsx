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
  Alert,
} from "react-native";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { useAuth } from "../context/AuthProvider";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { AuthStackList } from "../navigations/AuthStack";
import { recordAgreement } from "../services/userAgreementService";
import { supabase } from "../utils/supabase";

type SignUpScreenNavigationProp = NativeStackNavigationProp<
  AuthStackList,
  "SignUp"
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

const CheckboxContainer = styled(TouchableOpacity)`
  flex-direction: row;
  align-items: center;
  margin-top: 8px;
  margin-bottom: 16px;
`;

const CheckboxBox = styled(View)`
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border-width: 2px;
  justify-content: center;
  align-items: center;
  margin-right: 12px;
`;

const CheckboxText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  flex: 1;
`;

const SignUpButton = styled(TouchableOpacity)`
  height: 52px;
  border-radius: 12px;
  justify-content: center;
  align-items: center;
  margin-top: 8px;
`;

const SignUpButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
`;

const LoginContainer = styled(View)`
  flex-direction: row;
  justify-content: center;
  align-items: center;
  margin-top: 24px;
`;

const LoginText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
`;

const LoginLink = styled(TouchableOpacity)`
  margin-left: 4px;
`;

const LoginLinkText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-SemiBold";
`;

export default function SignUpScreen() {
  const theme = useColors();
  const navigation = useNavigation<SignUpScreenNavigationProp>();
  const { signUp } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 이메일 형식 검증 (Requirement 2.2)
  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // 입력 검증 (Requirements: 2.2, 2.3, 2.4, 2.5)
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
    if (password !== confirmPassword) {
      return "비밀번호가 일치하지 않습니다";
    }
    if (!agreedToTerms) {
      return "이용약관 및 개인정보처리방침에 동의해주세요";
    }
    return null;
  };

  // 회원가입 처리 (Requirements: 2.2, 2.3, 2.4, 2.5, 2.6, 11.1, 11.2, 11.3)
  const handleSignUp = async () => {
    // 입력 검증
    const validationError = validateInputs();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setLoading(true);

    try {
      // AuthContext의 signUp 메서드 호출
      const response = await signUp(email, password);

      if (response.success) {
        // 회원가입 성공 후 약관 동의 기록 (Requirements 11.1, 11.2, 11.3)
        // Supabase는 회원가입 후 자동으로 세션을 생성하므로 user 정보를 가져올 수 있음
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          // 약관 동의 기록 생성 (현재 약관 버전 "v1.0")
          const agreementResponse = await recordAgreement(user.id, "v1.0");

          if (!agreementResponse.success) {
            console.error("약관 동의 기록 실패:", agreementResponse.error);
            // 약관 동의 기록 실패는 회원가입 자체를 막지 않음 (선택사항)
          }
        }

        // 회원가입 성공 시 안내 메시지 표시 (Requirement 2.6)
        Alert.alert(
          "회원가입 완료",
          "회원가입이 완료되었습니다. 이메일을 확인해주세요.",
          [
            {
              text: "확인",
              onPress: () => {
                // LoginScreen으로 이동
                navigation.navigate("Login");
              },
            },
          ]
        );
      } else {
        // 오류 메시지 표시
        setError(response.error || "회원가입에 실패했습니다");
      }
    } catch (err) {
      console.error("회원가입 오류:", err);
      setError("회원가입 중 오류가 발생했습니다");
    } finally {
      setLoading(false);
    }
  };

  // 로그인 화면으로 이동
  const handleLoginPress = () => {
    navigation.navigate("Login");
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
            <Title style={{ color: theme.text }}>회원가입</Title>
            <Subtitle style={{ color: theme.textSecondary }}>
              새로운 계정을 만들어보세요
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
                placeholder="비밀번호를 입력하세요 (최소 6자)"
                placeholderTextColor={theme.muted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
            </InputContainer>

            <InputContainer>
              <InputLabel style={{ color: theme.text }}>
                비밀번호 확인
              </InputLabel>
              <Input
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderWidth: 1,
                  color: theme.text,
                }}
                placeholder="비밀번호를 다시 입력하세요"
                placeholderTextColor={theme.muted}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
            </InputContainer>

            <CheckboxContainer
              onPress={() => setAgreedToTerms(!agreedToTerms)}
              disabled={loading}
            >
              <CheckboxBox
                style={{
                  borderColor: agreedToTerms ? theme.primary : theme.border,
                  backgroundColor: agreedToTerms
                    ? theme.primary
                    : "transparent",
                }}
              >
                {agreedToTerms && (
                  <Ionicons
                    name="checkmark"
                    size={16}
                    color={theme.primaryFg}
                  />
                )}
              </CheckboxBox>
              <CheckboxText style={{ color: theme.text }}>
                이용약관 및 개인정보처리방침에 동의합니다
              </CheckboxText>
            </CheckboxContainer>

            <SignUpButton
              style={{ backgroundColor: theme.primary }}
              onPress={handleSignUp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={theme.primaryFg} />
              ) : (
                <SignUpButtonText style={{ color: theme.primaryFg }}>
                  회원가입
                </SignUpButtonText>
              )}
            </SignUpButton>

            <LoginContainer>
              <LoginText style={{ color: theme.textSecondary }}>
                이미 계정이 있으신가요?
              </LoginText>
              <LoginLink onPress={handleLoginPress} disabled={loading}>
                <LoginLinkText style={{ color: theme.primary }}>
                  로그인
                </LoginLinkText>
              </LoginLink>
            </LoginContainer>
          </ContentWrapper>
        </ScrollContainer>
      </KeyboardAvoidingView>
    </Container>
  );
}
