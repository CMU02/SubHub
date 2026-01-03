/**
 * 로그 타입 정의
 */
export type LogType = "error" | "info" | "event";

/**
 * 플랫폼 타입
 */
export type Platform = "ios" | "android";

/**
 * 네트워크 타입
 */
export type NetworkType = "wifi" | "cellular" | "unknown";

/**
 * 로그 데이터 인터페이스
 */
export interface LogData {
  logType: LogType;
  eventName: string;
  userId?: string;
  deviceId: string;
  platform: Platform;
  appVersion: string;
  osVersion: string;
  sessionId: string;
  screenName?: string;
  networkType?: NetworkType;
  message?: string;
  errorCode?: string;
  stackTrace?: string;
  extraJson?: string;
  timestamp?: number;
}

/**
 * 로그 전송 응답 인터페이스
 */
export interface LogResponse {
  code: number;
  message: string;
  requestId: string;
  logId?: number;
}

/**
 * 배치 로그 전송 응답 인터페이스
 */
export interface BatchLogResponse {
  code: number;
  message: string;
  requestId: string;
  summary: {
    total: number;
    success: number;
    failure: number;
  };
  results: Array<{
    success: boolean;
    logId?: number;
    error?: string;
  }>;
}

/**
 * 로그 전송 옵션
 */
export interface LogOptions {
  immediate?: boolean; // 즉시 전송 여부
  retryCount?: number; // 재시도 횟수
  timeout?: number; // 타임아웃 (ms)
}

/**
 * 로거 설정 인터페이스
 */
export interface LoggerConfig {
  baseUrl: string;
  batchSize?: number; // 배치 크기 (기본: 10)
  flushInterval?: number; // 플러시 간격 (ms, 기본: 30초)
  maxRetries?: number; // 최대 재시도 횟수 (기본: 3)
  timeout?: number; // 요청 타임아웃 (ms, 기본: 10초)
  enableConsoleLog?: boolean; // 콘솔 로그 활성화 (기본: __DEV__)
}
