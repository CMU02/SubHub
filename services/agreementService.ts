import { supabase } from "../utils/supabase";

const CURRENT_AGREEMENT_VERSION = "v1.0";

export interface AgreementRecord {
  id: string;
  user_id: string;
  agreed_at: string;
  agreement_version: string;
}

/**
 * 사용자의 최신 약관 동의 여부 확인
 */
export async function checkUserAgreement(
  userId: string
): Promise<{ success: boolean; hasAgreed: boolean; error?: string }> {
  try {
    const { data, error } = await supabase
      .from("user_agreements")
      .select("*")
      .eq("user_id", userId)
      .eq("agreement_version", CURRENT_AGREEMENT_VERSION)
      .single();

    if (error) {
      // 레코드가 없는 경우 (PGRST116)
      if (error.code === "PGRST116") {
        return { success: true, hasAgreed: false };
      }
      console.error("[checkUserAgreement] 오류:", error);
      return { success: false, hasAgreed: false, error: error.message };
    }

    return { success: true, hasAgreed: !!data };
  } catch (error) {
    console.error("[checkUserAgreement] 예외:", error);
    return {
      success: false,
      hasAgreed: false,
      error: "약관 동의 확인 중 오류가 발생했습니다",
    };
  }
}

/**
 * 사용자의 약관 동의 기록 생성
 */
export async function recordUserAgreement(
  userId: string
): Promise<{ success: boolean; data?: AgreementRecord; error?: string }> {
  try {
    const { data, error } = await supabase
      .from("user_agreements")
      .insert({
        user_id: userId,
        agreement_version: CURRENT_AGREEMENT_VERSION,
      })
      .select()
      .single();

    if (error) {
      console.error("[recordUserAgreement] 오류:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (error) {
    console.error("[recordUserAgreement] 예외:", error);
    return {
      success: false,
      error: "약관 동의 기록 중 오류가 발생했습니다",
    };
  }
}

/**
 * 사용자의 모든 약관 동의 기록 조회
 */
export async function getUserAgreementHistory(userId: string): Promise<{
  success: boolean;
  data?: AgreementRecord[];
  error?: string;
}> {
  try {
    const { data, error } = await supabase
      .from("user_agreements")
      .select("*")
      .eq("user_id", userId)
      .order("agreed_at", { ascending: false });

    if (error) {
      console.error("[getUserAgreementHistory] 오류:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data || [] };
  } catch (error) {
    console.error("[getUserAgreementHistory] 예외:", error);
    return {
      success: false,
      error: "약관 동의 기록 조회 중 오류가 발생했습니다",
    };
  }
}
