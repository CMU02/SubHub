import * as Sentry from "@sentry/react-native";

/**
 * 에러 타입 정의
 */
export enum ErrorType {
  AUTH = "auth",
  DATABASE = "database",
  STORAGE = "storage",
  NETWORK = "network",
  VALIDATION = "validation",
  UNKNOWN = "unknown",
}

/**
 * 에러 코드별 한국어 메시지 매핑
 */
const ERROR_MESSAGES: Record<string, string> = {
  // 인증 에러 (Requirements 3.4, 3.5, 4.6)
  invalid_credentials: "이메일 또는 비밀번호가 올바르지 않습니다",
  email_exists: "이미 가입된 이메일입니다",
  user_already_exists: "이미 가입된 이메일입니다",
  weak_password: "비밀번호는 최소 6자 이상이어야 합니다",
  invalid_email: "유효한 이메일 주소를 입력해주세요",
  email_not_confirmed: "이메일 인증이 필요합니다",
  user_not_found: "사용자를 찾을 수 없습니다",
  session_expired: "세션이 만료되었습니다. 다시 로그인해주세요",
  oauth_error: "Google 로그인에 실패했습니다. 다시 시도해주세요",

  // 데이터베이스 에러 (Requirement 10.5)
  permission_denied: "접근 권한이 없습니다",
  not_found: "요청한 데이터를 찾을 수 없습니다",
  duplicate_key: "이미 존재하는 데이터입니다",
  foreign_key_violation: "관련된 데이터가 존재하지 않습니다",
  check_violation: "데이터 검증에 실패했습니다",

  // 스토리지 에러
  file_too_large: "이미지 크기는 5MB 이하여야 합니다",
  invalid_file_type: "지원하지 않는 파일 형식입니다 (JPEG, PNG, WebP만 가능)",
  upload_failed: "이미지 업로드에 실패했습니다. 다시 시도해주세요",
  delete_failed: "이미지 삭제에 실패했습니다. 다시 시도해주세요",
  storage_quota_exceeded: "저장 공간이 부족합니다",

  // 네트워크 에러
  network_error: "네트워크 연결을 확인해주세요",
  timeout: "요청 시간이 초과되었습니다. 다시 시도해주세요",
  server_error: "서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요",

  // 검증 에러
  validation_error: "입력 정보를 확인해주세요",
  required_field: "필수 항목을 입력해주세요",

  // 기본 에러
  unknown_error: "작업에 실패했습니다. 다시 시도해주세요",
};

/** 에러처럼 생긴 값에서 읽는 필드 (Supabase·fetch·Error 공통). 없거나 타입이 다르면 undefined */
interface ErrorLike {
  code?: string;
  message?: string;
  name?: string;
  status?: number;
}

const asErrorLike = (error: unknown): ErrorLike => {
  if (typeof error !== "object" || error === null) return {};
  const e = error as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  return {
    code: str(e.code),
    message: str(e.message),
    name: str(e.name),
    status: typeof e.status === "number" ? e.status : undefined,
  };
};

const lowerMessage = (error: ErrorLike) => error.message?.toLowerCase() ?? "";

/**
 * Supabase 데이터베이스 에러 처리
 */
const handleDatabaseError = (error: ErrorLike): string => {
  // PostgreSQL 에러 코드 매핑
  if (error.code) {
    switch (error.code) {
      case "23505": // unique_violation
        return ERROR_MESSAGES.duplicate_key;
      case "23503": // foreign_key_violation
        return ERROR_MESSAGES.foreign_key_violation;
      case "23514": // check_violation
        return ERROR_MESSAGES.check_violation;
      case "42501": // insufficient_privilege
        return ERROR_MESSAGES.permission_denied;
      case "PGRST116": // Row not found
        return ERROR_MESSAGES.not_found;
      default:
        return ERROR_MESSAGES[error.code] || ERROR_MESSAGES.unknown_error;
    }
  }

  // 메시지 기반 매칭
  const message = lowerMessage(error);

  if (message.includes("permission") || message.includes("policy")) {
    return ERROR_MESSAGES.permission_denied;
  }

  if (message.includes("not found") || message.includes("no rows")) {
    return ERROR_MESSAGES.not_found;
  }

  if (message.includes("duplicate") || message.includes("unique")) {
    return ERROR_MESSAGES.duplicate_key;
  }

  return ERROR_MESSAGES.unknown_error;
};

/**
 * 스토리지 에러 처리
 */
const handleStorageError = (error: ErrorLike): string => {
  const message = lowerMessage(error);

  if (message.includes("size") || message.includes("large")) {
    return ERROR_MESSAGES.file_too_large;
  }

  if (message.includes("type") || message.includes("format")) {
    return ERROR_MESSAGES.invalid_file_type;
  }

  if (message.includes("quota") || message.includes("limit")) {
    return ERROR_MESSAGES.storage_quota_exceeded;
  }

  if (message.includes("permission") || message.includes("policy")) {
    return ERROR_MESSAGES.permission_denied;
  }

  return ERROR_MESSAGES.upload_failed;
};

/**
 * 네트워크 에러 처리
 */
const handleNetworkError = (error: ErrorLike): string => {
  const message = lowerMessage(error);

  if (message.includes("timeout") || message.includes("timed out")) {
    return ERROR_MESSAGES.timeout;
  }

  if (message.includes("network") || message.includes("fetch") || message.includes("connection")) {
    return ERROR_MESSAGES.network_error;
  }

  if (message.includes("500") || message.includes("502") || message.includes("503")) {
    return ERROR_MESSAGES.server_error;
  }

  return ERROR_MESSAGES.network_error;
};

/**
 * 에러 타입 감지
 */
const detectErrorType = (raw: unknown): ErrorType => {
  const error = asErrorLike(raw);
  // AuthError 타입 체크
  if (error.name === "AuthError" || error.status === 401 || error.status === 403) {
    return ErrorType.AUTH;
  }

  // 네트워크 에러 체크
  const message = lowerMessage(error);
  if (
    message.includes("network") ||
    message.includes("fetch") ||
    message.includes("timeout") ||
    message.includes("connection")
  ) {
    return ErrorType.NETWORK;
  }

  // 스토리지 에러 체크
  if (message.includes("storage") || message.includes("upload") || message.includes("file")) {
    return ErrorType.STORAGE;
  }

  // 데이터베이스 에러 체크
  if (
    error.code?.startsWith("23") || // PostgreSQL constraint violations
    error.code?.startsWith("42") || // PostgreSQL syntax/permission errors
    error.code?.startsWith("PGRST") || // PostgREST errors
    message.includes("database") ||
    message.includes("table") ||
    message.includes("column")
  ) {
    return ErrorType.DATABASE;
  }

  // 검증 에러 체크
  if (message.includes("validation") || message.includes("invalid")) {
    return ErrorType.VALIDATION;
  }

  return ErrorType.UNKNOWN;
};

/**
 * 공통 에러 핸들러
 * Supabase 에러를 한국어 메시지로 변환
 *
 * @param error 에러 객체
 * @param customMessage 커스텀 에러 메시지 (선택사항)
 * @returns 한국어 에러 메시지
 */
export const handleError = (error: unknown, customMessage?: string): string => {
  // 커스텀 메시지가 제공된 경우 우선 사용
  if (customMessage) {
    return customMessage;
  }

  // null 또는 undefined 에러
  if (!error) {
    return ERROR_MESSAGES.unknown_error;
  }

  // 문자열 에러
  if (typeof error === "string") {
    return error;
  }

  // 에러 타입 감지
  const errorType = detectErrorType(error);
  const errorLike = asErrorLike(error);

  // 에러 타입별 처리
  switch (errorType) {
    case ErrorType.DATABASE:
      return handleDatabaseError(errorLike);
    case ErrorType.STORAGE:
      return handleStorageError(errorLike);
    case ErrorType.NETWORK:
      return handleNetworkError(errorLike);
    case ErrorType.VALIDATION:
      return ERROR_MESSAGES.validation_error;
    default:
      return errorLike.message || ERROR_MESSAGES.unknown_error;
  }
};

/**
 * 특정 에러 코드에 대한 메시지 가져오기
 */
export const getErrorMessage = (code: string): string => {
  return ERROR_MESSAGES[code] || ERROR_MESSAGES.unknown_error;
};

/**
 * 에러 로깅 (개발 환경에서만)
 */
export const logError = (error: unknown, context?: string): void => {
  if (__DEV__) {
    console.error(`[Error${context ? ` - ${context}` : ""}]:`, error);
  }
};

/**
 * Sentry로 에러 로그 전송
 * - 원본 에러 객체·사용자 입력 등 개인정보가 담길 수 있는 값은 보내지 않는다
 */
export const sendErrorLog = (error: unknown, eventName: string, screenName?: string): void => {
  try {
    // Error 객체가 아닌 경우 Error 객체로 변환
    const errorObj = error instanceof Error ? error : new Error(String(error));

    Sentry.captureException(errorObj, {
      tags: {
        eventName,
        screenName: screenName ?? "unknown",
        errorType: detectErrorType(error),
      },
    });
  } catch (logSendError) {
    // 로그 전송 실패 시 콘솔에만 기록
    if (__DEV__) {
      console.error("[ErrorHandler] 에러 로그 전송 실패:", logSendError);
    }
  }
};

/**
 * 에러 객체 생성 헬퍼
 */
export const createError = (code: string, message?: string): Error => {
  return Object.assign(new Error(message || ERROR_MESSAGES[code] || ERROR_MESSAGES.unknown_error), {
    code,
  });
};
