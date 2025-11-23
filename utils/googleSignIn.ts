import {
  GoogleSignin,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { supabase } from "./supabase";
import { Platform } from "react-native";
import * as Crypto from "expo-crypto";

/**
 * Google Sign-In 초기화
 * 앱 시작 시 한 번만 호출되어야 합니다
 */
export const configureGoogleSignIn = () => {
  GoogleSignin.configure({
    // iOS Client ID (Google Cloud Console에서 생성) - iOS에서 필수
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    // Web Client ID (Supabase에서 사용, 필수)
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    // 오프라인 액세스 활성화 (refresh token 받기 위해 필요)
    offlineAccess: true,
    // 사용자 프로필 정보 요청
    scopes: ["profile", "email"],
  });
};

/**
 * Google Sign-In 결과 인터페이스
 */
export interface GoogleSignInResult {
  success: boolean;
  error?: string;
}

/**
 * Google Sign-In 에러 메시지 매핑
 */
const getGoogleErrorMessage = (error: any): string => {
  if (error.code === statusCodes.SIGN_IN_CANCELLED) {
    return "Google 로그인이 취소되었습니다";
  } else if (error.code === statusCodes.IN_PROGRESS) {
    return "이미 로그인 진행 중입니다";
  } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
    return "Google Play 서비스를 사용할 수 없습니다";
  } else {
    return "Google 로그인에 실패했습니다. 다시 시도해주세요";
  }
};

/**
 * Google Sign-In 실행 및 Supabase 인증
 * Requirements: 4.2, 4.3, 4.4, 4.5, 4.6
 *
 * iOS nonce 에러 해결: iOS에서만 nonce 생성 및 전달
 */
export const signInWithGoogle = async (): Promise<GoogleSignInResult> => {
  try {
    // iOS에서만 nonce 생성
    let nonce: string | undefined;
    if (Platform.OS === "ios") {
      // 랜덤 문자열 생성
      const randomString =
        Math.random().toString(36).substring(2, 15) +
        Math.random().toString(36).substring(2, 15);
      // SHA256 해시로 nonce 생성
      nonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        process.env.EXPO_PUBLIC_JWT_SECRET || ""
      );
      console.log("[Google Sign-In] iOS - nonce 생성됨");
    } else {
      console.log("[Google Sign-In] Android - nonce 생성 안 함");
    }

    // Google Sign-In 플로우 시작 (Requirement 4.3)
    await GoogleSignin.hasPlayServices();
    const userInfo = await GoogleSignin.signIn();

    // ID Token 추출 (Requirement 4.4)
    if (!userInfo.data?.idToken) {
      return {
        success: false,
        error: "Google 인증 토큰을 받지 못했습니다",
      };
    }

    console.log("[Google Sign-In] ID Token 받음");

    // Supabase에 ID Token으로 인증 (Requirement 4.5)
    // iOS: nonce 전달, Android: nonce 없이
    const authPayload: any = {
      provider: "google",
      token: userInfo.data.idToken,
    };

    // iOS에서만 nonce 추가
    if (Platform.OS === "ios" && nonce) {
      authPayload.nonce = nonce;
      console.log("[Google Sign-In] iOS - nonce와 함께 Supabase 인증");
    } else {
      console.log("[Google Sign-In] Android - nonce 없이 Supabase 인증");
    }

    const { data, error } = await supabase.auth.signInWithIdToken(authPayload);

    if (error) {
      console.error("Supabase Google 인증 에러:", error);
      console.error("에러 상세:", JSON.stringify(error, null, 2));
      return {
        success: false,
        error: "Google 로그인에 실패했습니다. 다시 시도해주세요",
      };
    }

    // 로그인 성공 (Requirement 4.6)
    console.log("Google 로그인 성공:", data.user?.email);
    return {
      success: true,
    };
  } catch (error: any) {
    console.error("Google Sign-In 에러:", error);
    return {
      success: false,
      error: getGoogleErrorMessage(error),
    };
  }
};

/**
 * Google Sign-Out
 * 현재 Google 계정 로그아웃
 */
export const signOutFromGoogle = async (): Promise<void> => {
  try {
    await GoogleSignin.signOut();
  } catch (error) {
    console.error("Google Sign-Out 에러:", error);
  }
};

/**
 * Google 계정 연결 해제
 * 앱에서 Google 계정 액세스 권한 완전히 제거
 */
export const revokeGoogleAccess = async (): Promise<void> => {
  try {
    await GoogleSignin.revokeAccess();
  } catch (error) {
    console.error("Google 액세스 해제 에러:", error);
  }
};
