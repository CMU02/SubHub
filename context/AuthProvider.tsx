import { supabase } from "../utils/supabase";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { Session, User } from "@supabase/supabase-js";
import { checkAgreement } from "../services/userAgreementService";
import { handleError } from "../utils/errorHandler";

// AuthContext 타입 정의
interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<AuthResponse>;
  signIn: (email: string, password: string) => Promise<AuthResponse>;
  signInWithGoogle: () => Promise<AuthResponse>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<AuthResponse>;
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
          error: handleError(error),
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
        error: handleError(error),
      };
    }
  };

  // 로그인 메서드 (Requirements: 3.2, 3.4, 3.5, 11.4)
  const signIn = async (
    email: string,
    password: string
  ): Promise<AuthResponse> => {
    try {
      // Supabase auth.signInWithPassword() 호출 (Requirement 3.2)
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // 에러 핸들링 및 한국어 메시지 매핑 (Requirements 3.4, 3.5)
        return {
          success: false,
          error: handleError(error),
        };
      }

      // 로그인 성공 후 약관 동의 확인 (Requirement 11.4)
      if (data.user) {
        const agreementResponse = await checkAgreement(data.user.id, "v1.0");

        if (agreementResponse.success && !agreementResponse.data) {
          // 최신 약관에 동의하지 않은 경우
          console.log("사용자가 최신 약관에 동의하지 않았습니다");
          // 선택사항: 약관 동의 화면으로 이동하는 로직을 여기에 추가할 수 있음
          // 현재는 로그를 남기고 로그인을 허용함
        }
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
        error: handleError(error),
      };
    }
  };

  // Google SSO 메서드 (Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 11.4)
  const signInWithGoogle = async (): Promise<AuthResponse> => {
    try {
      // React Native용 Google Sign-In 유틸리티 동적 임포트
      const { signInWithGoogle: googleSignIn } = await import(
        "../utils/googleSignIn"
      );

      // Google Sign-In 실행 및 Supabase 인증 (Requirements 4.3, 4.4, 4.5)
      const result = await googleSignIn();

      if (!result.success) {
        // 에러 핸들링 및 한국어 메시지 매핑 (Requirement 4.6)
        return {
          success: false,
          error: result.error || "Google 로그인에 실패했습니다",
        };
      }

      // 로그인 성공 후 약관 동의 확인 (Requirement 11.4)
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      if (currentUser) {
        const agreementResponse = await checkAgreement(currentUser.id, "v1.0");

        if (agreementResponse.success && !agreementResponse.data) {
          // 최신 약관에 동의하지 않은 경우
          console.log("사용자가 최신 약관에 동의하지 않았습니다");
          // 선택사항: 약관 동의 화면으로 이동하는 로직을 여기에 추가할 수 있음
          // 현재는 로그를 남기고 로그인을 허용함
        }
      }

      // 로그인 성공 - onAuthStateChange에서 세션 상태 업데이트됨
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

  // 계정 삭제 메서드 (스토어 심사 필수 요구사항)
  const deleteAccount = async (): Promise<AuthResponse> => {
    try {
      if (!user) {
        return {
          success: false,
          error: "로그인된 사용자가 없습니다",
        };
      }

      // 1. 사용자의 모든 구독 데이터 삭제
      const { error: subscriptionsError } = await supabase
        .from("subscriptions")
        .delete()
        .eq("user_id", user.id);

      if (subscriptionsError) {
        console.error("구독 데이터 삭제 오류:", subscriptionsError);
        return {
          success: false,
          error: "데이터 삭제 중 오류가 발생했습니다",
        };
      }

      // 2. 사용자 약관 동의 기록 삭제
      const { error: agreementsError } = await supabase
        .from("user_agreements")
        .delete()
        .eq("user_id", user.id);

      if (agreementsError) {
        console.error("약관 동의 기록 삭제 오류:", agreementsError);
        // 약관 동의 기록 삭제 실패는 치명적이지 않으므로 계속 진행
      }

      // 3. Supabase Auth 계정 삭제
      const { error: deleteError } = await supabase.rpc("delete_user");

      if (deleteError) {
        console.error("계정 삭제 오류:", deleteError);
        return {
          success: false,
          error: handleError(deleteError),
        };
      }

      // 4. 로컬 상태 초기화
      setUser(null);
      setSession(null);

      return {
        success: true,
      };
    } catch (error) {
      console.error("계정 삭제 처리 오류:", error);
      return {
        success: false,
        error: handleError(error),
      };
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
    deleteAccount,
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
