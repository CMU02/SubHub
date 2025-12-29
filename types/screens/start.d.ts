// Start 화면 Props 타입 정의
export interface StartScreenProps {
  // 로딩 상태
  isLoading: boolean;
  isGoogleLoading: boolean;

  // 핸들러
  onEmailSignIn: () => void;
  onGoogleSignIn: () => void;
}
