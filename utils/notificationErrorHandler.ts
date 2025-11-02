/**
 * 알림 관련 에러 핸들러
 * 알림 에러 코드를 한국어 메시지로 변환
 */

// 알림 에러 타입 정의
export enum NotificationErrorCode {
  PERMISSION_DENIED = "permission_denied",
  PERMISSION_UNDETERMINED = "permission_undetermined",
  SCHEDULING_FAILED = "scheduling_failed",
  NOTIFICATION_NOT_FOUND = "notification_not_found",
  STORAGE_ERROR = "storage_error",
  INVALID_DATE = "invalid_date",
  INVALID_SUBSCRIPTION = "invalid_subscription",
  SYNC_FAILED = "sync_failed",
  BADGE_UPDATE_FAILED = "badge_update_failed",
  PLATFORM_NOT_SUPPORTED = "platform_not_supported",
  UNKNOWN_ERROR = "unknown_error",
}

// 에러 메시지 매핑
const ERROR_MESSAGES: Record<NotificationErrorCode, string> = {
  [NotificationErrorCode.PERMISSION_DENIED]:
    "알림 권한이 필요합니다. 설정에서 권한을 허용해주세요",
  [NotificationErrorCode.PERMISSION_UNDETERMINED]:
    "알림 권한을 확인할 수 없습니다. 다시 시도해주세요",
  [NotificationErrorCode.SCHEDULING_FAILED]:
    "알림 예약에 실패했습니다. 다시 시도해주세요",
  [NotificationErrorCode.NOTIFICATION_NOT_FOUND]: "알림을 찾을 수 없습니다",
  [NotificationErrorCode.STORAGE_ERROR]:
    "알림 저장에 실패했습니다. 다시 시도해주세요",
  [NotificationErrorCode.INVALID_DATE]:
    "유효하지 않은 결제일입니다. 구독 정보를 확인해주세요",
  [NotificationErrorCode.INVALID_SUBSCRIPTION]: "유효하지 않은 구독 정보입니다",
  [NotificationErrorCode.SYNC_FAILED]:
    "알림 동기화에 실패했습니다. 다시 시도해주세요",
  [NotificationErrorCode.BADGE_UPDATE_FAILED]: "배지 업데이트에 실패했습니다",
  [NotificationErrorCode.PLATFORM_NOT_SUPPORTED]:
    "현재 플랫폼에서는 지원하지 않는 기능입니다",
  [NotificationErrorCode.UNKNOWN_ERROR]: "알림 처리 중 오류가 발생했습니다",
};

// 사용자 액션 제안 메시지
const ACTION_SUGGESTIONS: Partial<Record<NotificationErrorCode, string>> = {
  [NotificationErrorCode.PERMISSION_DENIED]:
    "설정 > SubHub > 알림에서 권한을 허용해주세요",
  [NotificationErrorCode.SCHEDULING_FAILED]:
    "잠시 후 다시 시도하거나 앱을 재시작해주세요",
  [NotificationErrorCode.STORAGE_ERROR]:
    "기기 저장 공간을 확인하고 다시 시도해주세요",
  [NotificationErrorCode.INVALID_DATE]:
    "구독 정보를 수정하여 올바른 결제일을 입력해주세요",
  [NotificationErrorCode.SYNC_FAILED]:
    "앱을 재시작하거나 구독 목록을 새로고침해주세요",
};

/**
 * 에러 객체를 분석하여 에러 코드 반환
 * @param error 에러 객체
 * @returns 에러 코드
 */
export function getErrorCode(error: any): NotificationErrorCode {
  // expo-notifications 에러 코드 매핑
  if (error?.code) {
    switch (error.code) {
      case "E_NOTIFICATIONS_PERMISSION_DENIED":
      case "ERR_NOTIFICATIONS_PERMISSION_DENIED":
        return NotificationErrorCode.PERMISSION_DENIED;

      case "E_NOTIFICATIONS_PERMISSION_UNDETERMINED":
        return NotificationErrorCode.PERMISSION_UNDETERMINED;

      case "E_NOTIFICATIONS_FAILED_TO_SCHEDULE":
        return NotificationErrorCode.SCHEDULING_FAILED;

      case "E_NOTIFICATIONS_NOT_FOUND":
        return NotificationErrorCode.NOTIFICATION_NOT_FOUND;

      case "E_NOTIFICATIONS_PLATFORM_NOT_SUPPORTED":
        return NotificationErrorCode.PLATFORM_NOT_SUPPORTED;
    }
  }

  // 에러 메시지 기반 매핑
  if (error?.message) {
    const message = error.message.toLowerCase();

    if (message.includes("permission")) {
      return NotificationErrorCode.PERMISSION_DENIED;
    }

    if (message.includes("schedule") || message.includes("scheduling")) {
      return NotificationErrorCode.SCHEDULING_FAILED;
    }

    if (message.includes("storage") || message.includes("asyncstorage")) {
      return NotificationErrorCode.STORAGE_ERROR;
    }

    if (message.includes("not found")) {
      return NotificationErrorCode.NOTIFICATION_NOT_FOUND;
    }

    if (message.includes("date") || message.includes("invalid")) {
      return NotificationErrorCode.INVALID_DATE;
    }

    if (message.includes("sync")) {
      return NotificationErrorCode.SYNC_FAILED;
    }

    if (message.includes("badge")) {
      return NotificationErrorCode.BADGE_UPDATE_FAILED;
    }
  }

  return NotificationErrorCode.UNKNOWN_ERROR;
}

/**
 * 에러 코드에 해당하는 한국어 메시지 반환
 * @param errorCode 에러 코드
 * @returns 한국어 에러 메시지
 */
export function getErrorMessage(errorCode: NotificationErrorCode): string {
  return (
    ERROR_MESSAGES[errorCode] ||
    ERROR_MESSAGES[NotificationErrorCode.UNKNOWN_ERROR]
  );
}

/**
 * 에러 코드에 해당하는 액션 제안 메시지 반환
 * @param errorCode 에러 코드
 * @returns 액션 제안 메시지 또는 null
 */
export function getActionSuggestion(
  errorCode: NotificationErrorCode
): string | null {
  return ACTION_SUGGESTIONS[errorCode] || null;
}

/**
 * 에러 객체를 처리하여 사용자 친화적인 메시지 반환
 * @param error 에러 객체
 * @returns 에러 메시지와 액션 제안
 */
export function handleNotificationError(error: any): {
  code: NotificationErrorCode;
  message: string;
  suggestion: string | null;
} {
  const errorCode = getErrorCode(error);
  const message = getErrorMessage(errorCode);
  const suggestion = getActionSuggestion(errorCode);

  // 에러 로깅
  console.error("알림 에러:", {
    code: errorCode,
    message,
    originalError: error,
  });

  return {
    code: errorCode,
    message,
    suggestion,
  };
}

/**
 * 에러를 사용자에게 표시할 전체 메시지로 포맷팅
 * @param error 에러 객체
 * @returns 포맷팅된 에러 메시지
 */
export function formatErrorMessage(error: any): string {
  const { message, suggestion } = handleNotificationError(error);

  if (suggestion) {
    return `${message}\n\n${suggestion}`;
  }

  return message;
}

/**
 * 특정 에러 코드인지 확인
 * @param error 에러 객체
 * @param targetCode 확인할 에러 코드
 * @returns 일치 여부
 */
export function isErrorCode(
  error: any,
  targetCode: NotificationErrorCode
): boolean {
  const errorCode = getErrorCode(error);
  return errorCode === targetCode;
}

/**
 * 권한 관련 에러인지 확인
 * @param error 에러 객체
 * @returns 권한 에러 여부
 */
export function isPermissionError(error: any): boolean {
  const errorCode = getErrorCode(error);
  return (
    errorCode === NotificationErrorCode.PERMISSION_DENIED ||
    errorCode === NotificationErrorCode.PERMISSION_UNDETERMINED
  );
}

/**
 * 재시도 가능한 에러인지 확인
 * @param error 에러 객체
 * @returns 재시도 가능 여부
 */
export function isRetryableError(error: any): boolean {
  const errorCode = getErrorCode(error);
  return [
    NotificationErrorCode.SCHEDULING_FAILED,
    NotificationErrorCode.STORAGE_ERROR,
    NotificationErrorCode.SYNC_FAILED,
    NotificationErrorCode.BADGE_UPDATE_FAILED,
    NotificationErrorCode.UNKNOWN_ERROR,
  ].includes(errorCode);
}

/**
 * 에러 발생 시 재시도 로직
 * @param fn 실행할 함수
 * @param maxRetries 최대 재시도 횟수 (기본: 3)
 * @param delay 재시도 간격 (ms, 기본: 1000)
 * @returns 함수 실행 결과
 */
export async function retryOnError<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: any;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      // 재시도 불가능한 에러면 즉시 throw
      if (!isRetryableError(error)) {
        throw error;
      }

      // 마지막 시도가 아니면 대기 후 재시도
      if (attempt < maxRetries) {
        console.log(`재시도 ${attempt}/${maxRetries}...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  // 모든 재시도 실패
  throw lastError;
}
