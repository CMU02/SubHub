import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Supabase 프로젝트 URL과 anon key를 환경 변수에서 가져옵니다
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";

// 환경 변수 검증 (Requirement 1.3)
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn(
    "⚠️ Supabase 환경 변수가 설정되지 않았습니다. " +
      ".env.local 파일에 EXPO_PUBLIC_SUPABASE_URL과 EXPO_PUBLIC_SUPABASE_ANON_KEY를 설정해주세요."
  );
}

// Supabase 클라이언트 생성 (Requirements 1.1, 1.2, 1.4)
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // AsyncStorage를 사용하여 세션 정보를 로컬에 저장 (Requirement 1.2)
    storage: AsyncStorage,
    // 토큰 자동 갱신 활성화 (Requirement 1.4)
    autoRefreshToken: true,
    // 세션 영속성 활성화
    persistSession: true,
    // URL에서 세션 감지 비활성화 (React Native 환경)
    detectSessionInUrl: false,
  },
});
