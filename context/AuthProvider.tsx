import { supabase } from "../utils/supabase";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { Session, User, AuthError } from "@supabase/supabase-js";

// AuthContext 타입 정의
interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<AuthResponse>;
  signIn: (email: string, password: string) => Promise<AuthResponse>;
  signInWithGoogle: () => Promise<AuthResponse>;
  signOut: () => Promise<void>;
}

// 인증 응답 타입
export interface AuthResponse {
  success: boolean;
  error?: string;
}

interface AuthProviderProps {
  children: ReactNode;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 에러 메시지 매핑 함수
const getErrorMessage = (error: AuthError | Error | null): string => {
  if (!error) return "알 수 없는 오류가 발생했습니다";

  // AuthError의 경우 code 속성 확인
  if ("code" in error) {
    const authError = error as AuthError;
    switch (authError.code) {
      case "invalid_credentials":
        return "이메일 또는 비밀번호가 올바르지 않습니다";
      case "email_exists":
      case "user_already_exists":
        return "이미 가입된 이메일입니다";
      case "weak_password":
        return "비밀번호는 최소 6자 이상이어야 합니다";
      case "invalid_email":
        return "유효한 이메일 주소를 입력해주세요";
      default:
        return authError.message || "인증 오류가 발생했습니다";
    }
  }

  // 네트워크 에러 확인
  if (error.message?.includes("network") || error.message?.includes("fetch")) {
    return "네트워크 연결을 확인해주세요";
  }

  return error.message || "알 수 없는 오류가 발생했습니다";
};

export default function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // 초기 세션 확인 (Requirement 5.1)
    const initializeAuth = async () => {
      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();

        setSession(currentSession);
        setUser(currentSession?.user ?? null);
      } catch (error) {
        console.error("세션 초기화 오류:", error);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // Supabase Auth 상태 변경 리스너 설정 (Requirement 5.1)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      setLoading(false);
    });

    // 클린업 함수
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // 이메일 형식 검증 함수
  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // 회원가입 메서드 (Requirements: 2.2, 2.3, 2.4, 2.5, 2.6, 2.7)
  const signUp = async (
    email: string,
    password: string
  ): Promise<AuthResponse> => {
    try {
      // 이메일 형식 검증 (Requirement 2.2)
      if (!isValidEmail(email)) {
        return {
          success: false,
          error: "유효한 이메일 주소를 입력해주세요",
        };
      }

      // 비밀번호 길이 검증 (Requirement 2.3)
      if (password.length < 6) {
        return {
          success: false,
          error: "비밀번호는 최소 6자 이상이어야 합니다",
        };
      }

      // Supabase auth.signUp() 호출 (Requirement 2.5)
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        // 에러 핸들링 및 한국어 메시지 매핑 (Requirement 2.7)
        return {
          success: false,
          error: getErrorMessage(error),
        };
      }

      // 회원가입 성공 (Requirement 2.6)
      return {
        success: true,
      };
    } catch (error) {
      console.error("회원가입 오류:", error);
      return {
        success: false,
        error: getErrorMessage(error as Error),
      };
    }
  };

  // 로그인 메서드 (Requirements: 3.2, 3.4, 3.5)
  const signIn = async (
    email: string,
    password: string
  ): Promise<AuthResponse> => {
    try {
      // Supabase auth.signInWithPassword() 호출 (Requirement 3.2)
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // 에러 핸들링 및 한국어 메시지 매핑 (Requirements 3.4, 3.5)
        return {
          success: false,
          error: getErrorMessage(error),
        };
      }

      // 세션은 Supabase 클라이언트가 자동으로 AsyncStorage에 저장 (Requirement 3.2)
      // onAuthStateChange 리스너가 상태를 업데이트함

      return {
        success: true,
      };
    } catch (error) {
      console.error("로그인 오류:", error);
      return {
        success: false,
        error: getErrorMessage(error as Error),
      };
    }
  };

  // Google SSO 메서드 (Requirements: 4.2, 4.3, 4.4, 4.5, 4.6)
  const signInWithGoogle = async (): Promise<AuthResponse> => {
    try {
      // Supabase auth.signInWithOAuth() 호출 (Requirement 4.3)
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          // OAuth 리디렉션 처리 (Requirement 4.3)
          redirectTo: undefined, // React Native에서는 딥링크 설정 필요
        },
      });

      if (error) {
        // 에러 핸들링 및 한국어 메시지 매핑 (Requirement 4.6)
        return {
          success: false,
          error: "Google 로그인에 실패했습니다. 다시 시도해주세요",
        };
      }

      // OAuth 플로우가 시작되면 성공으로 간주
      // 실제 인증 완료는 onAuthStateChange에서 처리됨
      return {
        success: true,
      };
    } catch (error) {
      console.error("Google SSO 오류:", error);
      return {
        success: false,
        error: "Google 로그인에 실패했습니다. 다시 시도해주세요",
      };
    }
  };

  // 로그아웃 메서드 (Requirement 5.4)
  const signOut = async (): Promise<void> => {
    try {
      // Supabase auth.signOut() 호출 (Requirement 5.4)
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("로그아웃 오류:", error);
        throw error;
      }

      // AsyncStorage 세션 삭제는 Supabase 클라이언트가 자동으로 처리
      // 상태 초기화는 onAuthStateChange 리스너가 처리
    } catch (error) {
      console.error("로그아웃 처리 오류:", error);
      // 에러가 발생해도 로컬 상태는 초기화
      setUser(null);
      setSession(null);
    }
  };

  const contextValue: AuthContextType = {
    user,
    session,
    loading,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
  };

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}

// AuthContext를 사용하기 위한 커스텀 훅
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
