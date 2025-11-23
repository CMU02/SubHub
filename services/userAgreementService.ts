import { supabase } from "../utils/supabase";

/**
 * 약관 동의 정보 인터페이스
 */
export interface UserAgreement {
  id: string;
  userId: string;
  agreedAt: string;
  agreementVersion: string;
}

/**
 * 서비스 응답 타입
 */
interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * 에러 메시지 매핑
 */
const ERROR_MESSAGES: Record<string, string> = {
  permission_denied: "접근 권한이 없습니다",
  not_found: "약관 동의 기록을 찾을 수 없습니다",
  network_error: "네트워크 연결을 확인해주세요",
  unknown_error: "작업에 실패했습니다. 다시 시도해주세요",
};

/**
 * Supabase 에러를 한국어 메시지로 변환
 */
const handleError = (error: any): string => {
  // Supabase 에러 코드 매핑
  if (error?.code) {
    return ERROR_MESSAGES[error.code] || ERROR_MESSAGES.unknown_error;
  }

  // 네트워크 에러
  if (
    error?.message?.includes("network") ||
    error?.message?.includes("fetch")
  ) {
    return ERROR_MESSAGES.network_error;
  }

  // 권한 에러
  if (
    error?.message?.includes("permission") ||
    error?.message?.includes("policy")
  ) {
    return ERROR_MESSAGES.permission_denied;
  }

  // 기본 에러 메시지
  return ERROR_MESSAGES.unknown_error;
};

/**
 * 약관 동의 기록 생성 (Requirements 11.1, 11.2, 11.3)
 * @param userId 사용자 ID
 * @param version 약관 버전 (예: "v1.0")
 * @returns 생성 성공 여부
 */
export const recordAgreement = async (
  userId: string,
  version: string
): Promise<ServiceResponse<UserAgreement>> => {
  try {
    // user_agreements 테이블에 동의 기록 생성
    // agreed_at은 데이터베이스에서 자동으로 NOW()로 설정됨 (Requirement 11.2)
    const { data: agreement, error } = await supabase
      .from("user_agreements")
      .insert({
        user_id: userId,
        agreement_version: version, // Requirement 11.3
      })
      .select()
      .single();

    if (error) {
      console.error("약관 동의 기록 생성 에러:", error);
      return {
        success: false,
        error: handleError(error),
      };
    }

    // 데이터베이스 컬럼명을 camelCase로 변환
    const formattedAgreement: UserAgreement = {
      id: agreement.id,
      userId: agreement.user_id,
      agreedAt: agreement.agreed_at,
      agreementVersion: agreement.agreement_version,
    };

    return {
      success: true,
      data: formattedAgreement,
    };
  } catch (error) {
    console.error("약관 동의 기록 생성 예외:", error);
    return {
      success: false,
      error: handleError(error),
    };
  }
};

/**
 * 약관 동의 여부 확인 (Requirement 11.4)
 * @param userId 사용자 ID
 * @param version 확인할 약관 버전 (예: "v1.0")
 * @returns 동의 여부
 */
export const checkAgreement = async (
  userId: string,
  version: string
): Promise<ServiceResponse<boolean>> => {
  try {
    // user_agreements 테이블에서 동의 기록 조회
    const { data: agreements, error } = await supabase
      .from("user_agreements")
      .select("*")
      .eq("user_id", userId)
      .eq("agreement_version", version);

    if (error) {
      console.error("약관 동의 확인 에러:", error);
      return {
        success: false,
        error: handleError(error),
      };
    }

    // 동의 기록이 존재하면 true, 없으면 false
    const hasAgreed = agreements && agreements.length > 0;

    return {
      success: true,
      data: hasAgreed,
    };
  } catch (error) {
    console.error("약관 동의 확인 예외:", error);
    return {
      success: false,
      error: handleError(error),
    };
  }
};

/**
 * 사용자의 모든 약관 동의 기록 조회
 * @param userId 사용자 ID
 * @returns 약관 동의 기록 배열
 */
export const getUserAgreements = async (
  userId: string
): Promise<ServiceResponse<UserAgreement[]>> => {
  try {
    // user_agreements 테이블에서 사용자의 모든 동의 기록 조회
    const { data: agreements, error } = await supabase
      .from("user_agreements")
      .select("*")
      .eq("user_id", userId)
      .order("agreed_at", { ascending: false });

    if (error) {
      console.error("약관 동의 기록 조회 에러:", error);
      return {
        success: false,
        error: handleError(error),
      };
    }

    // 데이터베이스 컬럼명을 camelCase로 변환
    const formattedAgreements: UserAgreement[] = (agreements || []).map(
      (agreement) => ({
        id: agreement.id,
        userId: agreement.user_id,
        agreedAt: agreement.agreed_at,
        agreementVersion: agreement.agreement_version,
      })
    );

    return {
      success: true,
      data: formattedAgreements,
    };
  } catch (error) {
    console.error("약관 동의 기록 조회 예외:", error);
    return {
      success: false,
      error: handleError(error),
    };
  }
};
