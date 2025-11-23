import { renderHook, act, waitFor } from "@testing-library/react-native";
import { useAuth } from "../context/AuthProvider";
import AuthProvider from "../context/AuthProvider";
import { supabase } from "../utils/supabase";
import { ReactNode } from "react";

// Supabase 모킹
jest.mock("../utils/supabase", () => ({
  supabase: {
    auth: {
      getSession: jest.fn(),
      getUser: jest.fn(),
      signUp: jest.fn(),
      signInWithPassword: jest.fn(),
      signOut: jest.fn(),
      onAuthStateChange: jest.fn(),
    },
  },
}));

// UserAgreementService 모킹
jest.mock("../services/userAgreementService", () => ({
  checkAgreement: jest.fn().mockResolvedValue({ success: true, data: true }),
}));

// ErrorHandler 모킹
jest.mock("../utils/errorHandler", () => ({
  handleError: jest.fn((error) => error.message || "알 수 없는 오류"),
}));

describe("AuthProvider", () => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AuthProvider>{children}</AuthProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();

    // 기본 모킹 설정
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: null },
    });

    (supabase.auth.onAuthStateChange as jest.Mock).mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
    });
  });

  describe("signUp", () => {
    it("유효한 이메일과 비밀번호로 회원가입 성공", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      (supabase.auth.signUp as jest.Mock).mockResolvedValue({
        data: { user: { id: "test-user-id", email: "test@example.com" } },
        error: null,
      });

      let response;
      await act(async () => {
        response = await result.current.signUp(
          "test@example.com",
          "password123"
        );
      });

      expect(response).toEqual({ success: true });
      expect(supabase.auth.signUp).toHaveBeenCalledWith({
        email: "test@example.com",
        password: "password123",
      });
    });

    it("유효하지 않은 이메일 형식으로 회원가입 실패", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      let response;
      await act(async () => {
        response = await result.current.signUp("invalid-email", "password123");
      });

      expect(response).toEqual({
        success: false,
        error: "유효한 이메일 주소를 입력해주세요",
      });
      expect(supabase.auth.signUp).not.toHaveBeenCalled();
    });

    it("6자 미만의 비밀번호로 회원가입 실패", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      let response;
      await act(async () => {
        response = await result.current.signUp("test@example.com", "12345");
      });

      expect(response).toEqual({
        success: false,
        error: "비밀번호는 최소 6자 이상이어야 합니다",
      });
      expect(supabase.auth.signUp).not.toHaveBeenCalled();
    });
  });

  describe("signIn", () => {
    it("유효한 이메일과 비밀번호로 로그인 성공", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      const mockUser = { id: "test-user-id", email: "test@example.com" };
      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: { user: mockUser, session: { access_token: "token" } },
        error: null,
      });

      let response;
      await act(async () => {
        response = await result.current.signIn(
          "test@example.com",
          "password123"
        );
      });

      expect(response).toEqual({ success: true });
      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: "test@example.com",
        password: "password123",
      });
    });

    it("잘못된 이메일 또는 비밀번호로 로그인 실패", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: { user: null, session: null },
        error: { message: "Invalid credentials" },
      });

      let response: any;
      await act(async () => {
        response = await result.current.signIn("test@example.com", "wrong");
      });

      expect(response?.success).toBe(false);
      expect(response?.error).toBeDefined();
    });
  });

  describe("signOut", () => {
    it("로그아웃 성공", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      (supabase.auth.signOut as jest.Mock).mockResolvedValue({
        error: null,
      });

      await act(async () => {
        await result.current.signOut();
      });

      expect(supabase.auth.signOut).toHaveBeenCalled();
    });
  });
});
