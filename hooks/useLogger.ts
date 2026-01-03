import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  LogData,
  LogResponse,
  BatchLogResponse,
  LogOptions,
} from "../types/log.types";
import LogService from "../services/logService";

// 로그 서비스 인스턴스 (싱글톤)
let logServiceInstance: LogService | null = null;

/**
 * 로그 서비스 인스턴스 가져오기
 */
const getLogService = (): LogService => {
  if (!logServiceInstance) {
    logServiceInstance = new LogService({
      baseUrl: "https://your-server.com", // 실제 서버 URL로 변경 필요
      batchSize: 10,
      flushInterval: 30000,
      maxRetries: 3,
      timeout: 10000,
      enableConsoleLog: __DEV__,
    });
  }
  return logServiceInstance;
};

/**
 * 단일 로그 전송 훅
 */
export const useSendLog = (options?: LogOptions) => {
  const queryClient = useQueryClient();

  return useMutation<LogResponse, Error, Partial<LogData>>({
    mutationFn: async (logData: Partial<LogData>) => {
      const logService = getLogService();

      if (options?.retryCount !== undefined) {
        return logService.sendLogWithRetry(logData, options.retryCount);
      }

      return logService.sendLog(logData);
    },
    onSuccess: (data, variables) => {
      if (__DEV__) {
        console.log("[useSendLog] 로그 전송 성공:", data);
      }

      // 성공 시 캐시 무효화 (필요한 경우)
      queryClient.invalidateQueries({ queryKey: ["logs"] });
    },
    onError: (error, variables) => {
      if (__DEV__) {
        console.error("[useSendLog] 로그 전송 실패:", error);
      }
    },
    retry: options?.retryCount ?? 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
};

/**
 * 배치 로그 전송 훅
 */
export const useSendBatchLogs = (options?: LogOptions) => {
  const queryClient = useQueryClient();

  return useMutation<BatchLogResponse, Error, Partial<LogData>[]>({
    mutationFn: async (logs: Partial<LogData>[]) => {
      const logService = getLogService();

      if (options?.retryCount !== undefined) {
        return logService.sendBatchLogsWithRetry(logs, options.retryCount);
      }

      return logService.sendBatchLogs(logs);
    },
    onSuccess: (data, variables) => {
      if (__DEV__) {
        console.log("[useSendBatchLogs] 배치 로그 전송 성공:", data);
      }

      // 성공 시 캐시 무효화 (필요한 경우)
      queryClient.invalidateQueries({ queryKey: ["logs"] });
    },
    onError: (error, variables) => {
      if (__DEV__) {
        console.error("[useSendBatchLogs] 배치 로그 전송 실패:", error);
      }
    },
    retry: options?.retryCount ?? 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
};

/**
 * 로그 서비스 설정 업데이트 훅
 */
export const useUpdateLoggerConfig = () => {
  return useMutation<
    void,
    Error,
    Partial<import("../types/log.types").LoggerConfig>
  >({
    mutationFn: async (config) => {
      const logService = getLogService();
      logService.updateConfig(config);
    },
    onSuccess: () => {
      if (__DEV__) {
        console.log("[useUpdateLoggerConfig] 로거 설정 업데이트 완료");
      }
    },
  });
};

/**
 * 새 세션 시작 훅
 */
export const useStartNewSession = () => {
  return useMutation<void, Error, void>({
    mutationFn: async () => {
      const logService = getLogService();
      logService.startNewSession();
    },
    onSuccess: () => {
      if (__DEV__) {
        console.log("[useStartNewSession] 새 세션 시작");
      }
    },
  });
};
