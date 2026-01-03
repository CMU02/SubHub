import { LogData, LogType, LoggerConfig } from "../types/log.types";
import LogService from "../services/logService";

/**
 * 로거 클래스 - 큐 기반 배치 로그 전송
 * 로그를 큐에 저장하고 주기적으로 또는 배치 크기에 도달하면 전송
 */
class Logger {
  private logService: LogService;
  private logQueue: Partial<LogData>[] = [];
  private config: Required<LoggerConfig>;
  private flushTimer: NodeJS.Timeout | null = null;

  constructor(config: LoggerConfig) {
    this.config = {
      batchSize: 10,
      flushInterval: 30000, // 30초
      maxRetries: 3,
      timeout: 10000,
      enableConsoleLog: __DEV__,
      ...config,
    };

    this.logService = new LogService(this.config);
    this.startFlushTimer();
  }

  /**
   * 주기적 플러시 타이머 시작
   */
  private startFlushTimer(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }

    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.config.flushInterval);
  }

  /**
   * 로그를 큐에 추가
   */
  private addToQueue(logData: Partial<LogData>): void {
    this.logQueue.push(logData);

    if (this.config.enableConsoleLog) {
      console.log(
        `[Logger] 로그 큐에 추가: ${logData.eventName} (큐 크기: ${this.logQueue.length})`
      );
    }

    // 배치 크기에 도달하면 즉시 전송
    if (this.logQueue.length >= this.config.batchSize) {
      this.flush();
    }
  }

  /**
   * 에러 로그 기록
   */
  error(
    eventName: string,
    error: Error,
    screenName?: string,
    extraData?: any
  ): void {
    const logData: Partial<LogData> = {
      logType: "error" as LogType,
      eventName,
      message: error.message,
      errorCode: error.name,
      stackTrace: error.stack,
      screenName,
      extraJson: extraData ? JSON.stringify(extraData) : undefined,
    };

    this.addToQueue(logData);
  }

  /**
   * 이벤트 로그 기록
   */
  event(eventName: string, screenName?: string, extraData?: any): void {
    const logData: Partial<LogData> = {
      logType: "event" as LogType,
      eventName,
      screenName,
      extraJson: extraData ? JSON.stringify(extraData) : undefined,
    };

    this.addToQueue(logData);
  }

  /**
   * 정보 로그 기록
   */
  info(
    eventName: string,
    message: string,
    screenName?: string,
    extraData?: any
  ): void {
    const logData: Partial<LogData> = {
      logType: "info" as LogType,
      eventName,
      message,
      screenName,
      extraJson: extraData ? JSON.stringify(extraData) : undefined,
    };

    this.addToQueue(logData);
  }

  /**
   * 즉시 로그 전송 (큐를 거치지 않음)
   */
  async sendImmediate(logData: Partial<LogData>): Promise<void> {
    try {
      await this.logService.sendLogWithRetry(logData);

      if (this.config.enableConsoleLog) {
        console.log(`[Logger] 즉시 로그 전송 완료: ${logData.eventName}`);
      }
    } catch (error) {
      if (this.config.enableConsoleLog) {
        console.error(
          `[Logger] 즉시 로그 전송 실패: ${logData.eventName}`,
          error
        );
      }

      // 실패한 로그를 큐에 추가하여 나중에 재시도
      this.addToQueue(logData);
    }
  }

  /**
   * 큐의 로그들을 서버로 전송
   */
  async flush(): Promise<void> {
    if (this.logQueue.length === 0) {
      return;
    }

    const logsToSend = [...this.logQueue];
    this.logQueue = []; // 큐 비우기

    try {
      const result = await this.logService.sendBatchLogsWithRetry(logsToSend);

      if (this.config.enableConsoleLog) {
        console.log(`[Logger] 배치 로그 전송 완료:`, result.summary);
      }
    } catch (error) {
      if (this.config.enableConsoleLog) {
        console.error("[Logger] 배치 로그 전송 실패:", error);
      }

      // 실패한 로그들을 다시 큐의 앞쪽에 추가 (우선순위)
      this.logQueue.unshift(...logsToSend);
    }
  }

  /**
   * 강제 플러시 (앱 종료 시 등)
   */
  async forceFlush(): Promise<void> {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }

    await this.flush();
  }

  /**
   * 새 세션 시작
   */
  startNewSession(): void {
    this.logService.startNewSession();

    if (this.config.enableConsoleLog) {
      console.log("[Logger] 새 세션 시작");
    }
  }

  /**
   * 설정 업데이트
   */
  updateConfig(newConfig: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.logService.updateConfig(newConfig);

    // 플러시 간격이 변경된 경우 타이머 재시작
    if (newConfig.flushInterval) {
      this.startFlushTimer();
    }

    if (this.config.enableConsoleLog) {
      console.log("[Logger] 설정 업데이트 완료");
    }
  }

  /**
   * 큐 상태 조회
   */
  getQueueStatus(): { queueSize: number; config: Required<LoggerConfig> } {
    return {
      queueSize: this.logQueue.length,
      config: this.config,
    };
  }

  /**
   * 로거 정리 (메모리 해제)
   */
  destroy(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }

    // 남은 로그들 강제 전송
    this.flush().catch((error) => {
      if (this.config.enableConsoleLog) {
        console.error("[Logger] 종료 시 로그 전송 실패:", error);
      }
    });
  }
}

// 싱글톤 로거 인스턴스
let loggerInstance: Logger | null = null;

/**
 * 로거 인스턴스 가져오기 (싱글톤)
 */
export const getLogger = (config?: LoggerConfig): Logger => {
  if (!loggerInstance) {
    const defaultConfig: LoggerConfig = {
      baseUrl: "https://your-server.com", // 실제 서버 URL로 변경 필요
      batchSize: 10,
      flushInterval: 30000,
      maxRetries: 3,
      timeout: 10000,
      enableConsoleLog: __DEV__,
    };

    loggerInstance = new Logger(config || defaultConfig);
  }

  return loggerInstance;
};

/**
 * 로거 인스턴스 재생성 (설정 변경 시)
 */
export const createLogger = (config: LoggerConfig): Logger => {
  if (loggerInstance) {
    loggerInstance.destroy();
  }

  loggerInstance = new Logger(config);
  return loggerInstance;
};

/**
 * 편의 함수들
 */
export const logError = (
  eventName: string,
  error: Error,
  screenName?: string,
  extraData?: any
): void => {
  getLogger().error(eventName, error, screenName, extraData);
};

export const logEvent = (
  eventName: string,
  screenName?: string,
  extraData?: any
): void => {
  getLogger().event(eventName, screenName, extraData);
};

export const logInfo = (
  eventName: string,
  message: string,
  screenName?: string,
  extraData?: any
): void => {
  getLogger().info(eventName, message, screenName, extraData);
};

export const flushLogs = async (): Promise<void> => {
  await getLogger().flush();
};

export const forceFlushLogs = async (): Promise<void> => {
  await getLogger().forceFlush();
};

export default Logger;
