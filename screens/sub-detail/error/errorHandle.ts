// screens/sub-detail/error/errorHandle.ts

// 에러 타입 정의
export const ERROR_TYPES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  PERMISSION: "PERMISSION",
  NETWORK: "NETWORK",
  NOT_FOUND: "NOT_FOUND",
  UNKNOWN: "UNKNOWN",
} as const;

export type ErrorType = (typeof ERROR_TYPES)[keyof typeof ERROR_TYPES];

// 에러 핸들러 설정
interface ErrorHandler {
  match: (errorMessage: string) => boolean;
  messageKey: string;
  action: "goBack" | "retry" | "none";
}

export const ERROR_HANDLERS: Record<ErrorType, ErrorHandler> = {
  [ERROR_TYPES.UNAUTHORIZED]: {
    match: (msg) => msg.includes("unauthorized") || msg.includes("401"),
    messageKey: "errors.unauthorized",
    action: "goBack",
  },
  [ERROR_TYPES.PERMISSION]: {
    match: (msg) => msg.includes("permission") || msg.includes("403"),
    messageKey: "errors.unauthorized",
    action: "goBack",
  },
  [ERROR_TYPES.NETWORK]: {
    match: (msg) =>
      msg.includes("network") ||
      msg.includes("fetch") ||
      msg.includes("timeout"),
    messageKey: "errors.network",
    action: "retry",
  },
  [ERROR_TYPES.NOT_FOUND]: {
    match: (msg) => msg.includes("not found") || msg.includes("404"),
    messageKey: "errors.notFound",
    action: "none",
  },
  [ERROR_TYPES.UNKNOWN]: {
    match: () => true,
    messageKey: "subscriptionDetail.loadingError",
    action: "none",
  },
};

// 에러 타입 감지 함수
export const detectErrorType = (errorMessage: string): ErrorType => {
  const normalizedMessage = errorMessage.toLowerCase();

  for (const [type, handler] of Object.entries(ERROR_HANDLERS)) {
    if (type !== ERROR_TYPES.UNKNOWN && handler.match(normalizedMessage)) {
      return type as ErrorType;
    }
  }

  return ERROR_TYPES.UNKNOWN;
};

// 에러 정보 반환 함수
export const getErrorInfo = (errorMessage: string) => {
  const errorType = detectErrorType(errorMessage);
  const handler = ERROR_HANDLERS[errorType];

  return {
    type: errorType,
    messageKey: handler.messageKey,
    action: handler.action,
  };
};
