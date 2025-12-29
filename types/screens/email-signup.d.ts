// EmailSignUp 화면 Props 타입 정의
export interface EmailSignUpScreenProps {
  // 입력 상태
  email: string;
  password: string;
  confirmPassword: string;

  // 로딩 상태
  isLoading: boolean;

  // 에러 상태
  emailError: string;
  passwordError: string;
  confirmPasswordError: string;

  // 핸들러
  onEmailChange: (text: string) => void;
  onPasswordChange: (text: string) => void;
  onConfirmPasswordChange: (text: string) => void;
  onSignUp: () => void;
  onNavigateToSignIn: () => void;
}
