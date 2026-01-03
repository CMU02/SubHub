import axios, { AxiosInstance, AxiosResponse } from "axios";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Network from "expo-network";
import {
  LogData,
  LogResponse,
  BatchLogResponse,
  LoggerConfig,
  NetworkType,
} from "../types/log.types";

/**
 * 로그 전송 서비스 클래스
 * axios를 사용하여 로그를 서버로 전송하는 기능을 제공
 */
class LogService {
  private axiosInstance: AxiosInstance;
  private config: Required<LoggerConfig>;
  private deviceId: string | null = null;
  private sessionId: string;

  constructor(config: LoggerConfig) {
    // 기본 설정 병합
    this.config = {
      batchSize: 10,
      flushInterval: 30000, // 30초
      maxRetries: 3,
      timeout: 10000, // 10초
      enableConsoleLog: __DEV__,
      ...config,
    };

    // axios 인스턴스 생성
    this.axiosInstance = axios.create({
      baseURL: this.config.baseUrl,
      timeout: this.config.timeout,
      headers: {
        "Content-Type": "application/json",
      },
    });

    // 세션 ID 생성
    this.sessionId = this.generateSessionId();

    // 요청/응답 인터셉터 설정
    this.setupInterceptors();
  }

  /**
   * axios 인터셉터 설정
   */
  private setupInterceptors(): void {
    // 요청 인터셉터
    this.axiosInstance.interceptors.request.use(
      (config) => {
        if (this.config.enableConsoleLog) {
          console.log("[LogService] 요청:", config.url, config.data);
        }
        return config;
      },
      (error) => {
        if (this.config.enableConsoleLog) {
          console.error("[LogService] 요청 에러:", error);
        }
        return Promise.reject(error);
      }
    );

    // 응답 인터셉터
    this.axiosInstance.interceptors.response.use(
      (response) => {
        if (this.config.enableConsoleLog) {
          console.log("[LogService] 응답:", response.status, response.data);
        }
        return response;
      },
      (error) => {
        if (this.config.enableConsoleLog) {
          console.error(
            "[LogService] 응답 에러:",
            error.response?.status,
            error.message
          );
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * 디바이스 ID 가져오기 (AsyncStorage에서 영구 저장)
   */
  private async getDeviceId(): Promise<string> {
    if (this.deviceId) {
      return this.deviceId;
    }

    try {
      let storedDeviceId = await AsyncStorage.getItem("device_id");

      if (!storedDeviceId) {
        storedDeviceId = this.generateDeviceId();
        await AsyncStorage.setItem("device_id", storedDeviceId);
      }

      this.deviceId = storedDeviceId;
      return storedDeviceId;
    } catch (error) {
      // AsyncStorage 실패 시 임시 ID 생성
      this.deviceId = this.generateDeviceId();
      return this.deviceId;
    }
  }

  /**
   * 디바이스 ID 생성
   */
  private generateDeviceId(): string {
    return (
      "device-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9)
    );
  }

  /**
   * 세션 ID 생성
   */
  private generateSessionId(): string {
    return (
      "session-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5)
    );
  }

  /**
   * 네트워크 타입 가져오기
   */
  private async getNetworkType(): Promise<NetworkType> {
    try {
      const networkState = await Network.getNetworkStateAsync();

      if (!networkState.isConnected) {
        return "unknown";
      }

      switch (networkState.type) {
        case Network.NetworkStateType.WIFI:
          return "wifi";
        case Network.NetworkStateType.CELLULAR:
          return "cellular";
        default:
          return "unknown";
      }
    } catch (error) {
      return "unknown";
    }
  }

  /**
   * 앱 버전 가져오기
   */
  private getAppVersion(): string {
    // app.json에서 버전 정보를 가져오거나 하드코딩
    return "1.0.1"; // package.json의 version과 동일
  }

  /**
   * OS 버전 가져오기
   */
  private getOsVersion(): string {
    return Platform.Version.toString();
  }

  /**
   * 로그 데이터 완성
   */
  private async completeLogData(
    partialLog: Partial<LogData>
  ): Promise<LogData> {
    const deviceId = await this.getDeviceId();
    const networkType = await this.getNetworkType();

    return {
      deviceId,
      platform: Platform.OS as "ios" | "android",
      appVersion: this.getAppVersion(),
      osVersion: this.getOsVersion(),
      sessionId: this.sessionId,
      networkType,
      timestamp: Date.now(),
      ...partialLog,
      logType: partialLog.logType!,
      eventName: partialLog.eventName!,
    };
  }

  /**
   * 단일 로그 전송
   */
  async sendLog(logData: Partial<LogData>): Promise<LogResponse> {
    const completeLog = await this.completeLogData(logData);

    try {
      const response: AxiosResponse<LogResponse> =
        await this.axiosInstance.post("/api/logs", completeLog);

      return response.data;
    } catch (error) {
      if (this.config.enableConsoleLog) {
        console.error("[LogService] 단일 로그 전송 실패:", error);
      }
      throw error;
    }
  }

  /**
   * 배치 로그 전송
   */
  async sendBatchLogs(logs: Partial<LogData>[]): Promise<BatchLogResponse> {
    const completeLogs = await Promise.all(
      logs.map((log) => this.completeLogData(log))
    );

    try {
      const response: AxiosResponse<BatchLogResponse> =
        await this.axiosInstance.post("/api/logs/batch", completeLogs);

      return response.data;
    } catch (error) {
      if (this.config.enableConsoleLog) {
        console.error("[LogService] 배치 로그 전송 실패:", error);
      }
      throw error;
    }
  }

  /**
   * 재시도 로직이 포함된 로그 전송
   */
  async sendLogWithRetry(
    logData: Partial<LogData>,
    retries: number = this.config.maxRetries
  ): Promise<LogResponse> {
    let lastError: any;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await this.sendLog(logData);
      } catch (error) {
        lastError = error;

        if (attempt < retries) {
          // 지수 백오프: 1초, 2초, 4초...
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise((resolve) => setTimeout(resolve, delay));

          if (this.config.enableConsoleLog) {
            console.log(
              `[LogService] 재시도 ${attempt + 1}/${retries} (${delay}ms 후)`
            );
          }
        }
      }
    }

    throw lastError;
  }

  /**
   * 재시도 로직이 포함된 배치 로그 전송
   */
  async sendBatchLogsWithRetry(
    logs: Partial<LogData>[],
    retries: number = this.config.maxRetries
  ): Promise<BatchLogResponse> {
    let lastError: any;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await this.sendBatchLogs(logs);
      } catch (error) {
        lastError = error;

        if (attempt < retries) {
          // 지수 백오프: 1초, 2초, 4초...
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise((resolve) => setTimeout(resolve, delay));

          if (this.config.enableConsoleLog) {
            console.log(
              `[LogService] 배치 재시도 ${
                attempt + 1
              }/${retries} (${delay}ms 후)`
            );
          }
        }
      }
    }

    throw lastError;
  }

  /**
   * 설정 업데이트
   */
  updateConfig(newConfig: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...newConfig };

    // baseUrl이 변경된 경우 axios 인스턴스 재생성
    if (newConfig.baseUrl) {
      this.axiosInstance = axios.create({
        baseURL: this.config.baseUrl,
        timeout: this.config.timeout,
        headers: {
          "Content-Type": "application/json",
        },
      });
      this.setupInterceptors();
    }
  }

  /**
   * 새 세션 시작
   */
  startNewSession(): void {
    this.sessionId = this.generateSessionId();
  }
}

export default LogService;
