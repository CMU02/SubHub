import { AppState, AppStateStatus, Platform } from "react-native";
import { getLogger, createLogger, forceFlushLogs } from "./logger";
import { LoggerConfig } from "../types/log.types";

/**
 * 로거 초기화 설정
 */
const DEFAULT_LOGGER_CONFIG: LoggerConfig = {
  baseUrl: __DEV__
    ? Platform.OS === "ios"
      ? "http:localhost:8080"
      : "http://10.0.2.2:8080"
    : "https://your-server.com", // 실제 서버 URL로 변경 필요
  batchSize: 10,
  flushInterval: 30000, // 30초
  maxRetries: 3,
  timeout: 10000, // 10초
  enableConsoleLog: __DEV__,
};

// AppState 리스너 subscription 저장
let appStateSubscription: any = null;

/**
 * 앱 시작 시 로거 초기화
 */
export const initializeLogger = (config?: Partial<LoggerConfig>): void => {
  const finalConfig = { ...DEFAULT_LOGGER_CONFIG, ...config };

  // 로거 인스턴스 생성
  createLogger(finalConfig);

  // 앱 상태 변경 리스너 등록 (subscription 저장)
  appStateSubscription = AppState.addEventListener(
    "change",
    handleAppStateChange
  );

  if (__DEV__) {
    console.log("[LoggerSetup] 로거 초기화 완료:", finalConfig);
  }
};

/**
 * 앱 상태 변경 핸들러
 * 앱이 백그라운드로 이동하거나 종료될 때 로그 강제 전송
 */
const handleAppStateChange = (nextAppState: AppStateStatus): void => {
  if (nextAppState === "background" || nextAppState === "inactive") {
    // 앱이 백그라운드로 이동할 때 로그 강제 전송
    forceFlushLogs().catch((error) => {
      if (__DEV__) {
        console.error("[LoggerSetup] 백그라운드 로그 전송 실패:", error);
      }
    });

    if (__DEV__) {
      console.log("[LoggerSetup] 앱 백그라운드 이동 - 로그 강제 전송");
    }
  }
};

/**
 * 로거 정리 (앱 종료 시)
 */
export const cleanupLogger = async (): Promise<void> => {
  try {
    // 앱 상태 리스너 제거 (subscription 해제)
    if (appStateSubscription) {
      appStateSubscription.remove();
      appStateSubscription = null;
    }

    // 남은 로그 강제 전송
    await forceFlushLogs();

    // 로거 인스턴스 정리
    const logger = getLogger();
    logger.destroy();

    if (__DEV__) {
      console.log("[LoggerSetup] 로거 정리 완료");
    }
  } catch (error) {
    if (__DEV__) {
      console.error("[LoggerSetup] 로거 정리 실패:", error);
    }
  }
};

/**
 * 로거 상태 확인
 */
export const getLoggerStatus = () => {
  const logger = getLogger();
  return logger.getQueueStatus();
};

/**
 * 로거 설정 업데이트
 */
export const updateLoggerConfig = (config: Partial<LoggerConfig>): void => {
  const logger = getLogger();
  logger.updateConfig(config);

  if (__DEV__) {
    console.log("[LoggerSetup] 로거 설정 업데이트:", config);
  }
};

/**
 * 새 세션 시작 (로그인 시 등)
 */
export const startNewLoggerSession = (): void => {
  const logger = getLogger();
  logger.startNewSession();

  if (__DEV__) {
    console.log("[LoggerSetup] 새 로거 세션 시작");
  }
};
