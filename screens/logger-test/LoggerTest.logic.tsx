import React from "react";
import { Alert } from "react-native";
import LoggerTestScreen from "./LoggerTest.screen";
import { useSendLog, useSendBatchLogs } from "../../hooks/useLogger";
import { logEvent, logError, logInfo } from "../../utils/logger";

// ============================================
// Logic Component
// ============================================

const LoggerTestLogic: React.FC = () => {
  // TanStack Query 훅 사용
  const sendLogMutation = useSendLog({ retryCount: 3 });
  const sendBatchLogsMutation = useSendBatchLogs({ retryCount: 2 });

  const screenName = "LoggerTestScreen";

  // ============================================
  // 이벤트 핸들러들
  // ============================================

  /**
   * 단일 이벤트 로그 전송 (직접 큐 사용)
   */
  const handleEventLog = (): void => {
    logEvent("button_click", screenName, {
      buttonName: "event_log_button",
      timestamp: Date.now(),
    });

    Alert.alert("성공", "이벤트 로그가 큐에 추가되었습니다.");
  };

  /**
   * 에러 로그 전송 (직접 큐 사용)
   */
  const handleErrorLog = (): void => {
    const testError = new Error("테스트 에러입니다");

    logError("test_error", testError, screenName, {
      testData: "error_log_test",
      timestamp: Date.now(),
    });

    Alert.alert("성공", "에러 로그가 큐에 추가되었습니다.");
  };

  /**
   * 정보 로그 전송 (직접 큐 사용)
   */
  const handleInfoLog = (): void => {
    logInfo("test_info", "테스트 정보 로그입니다", screenName, {
      infoType: "manual_test",
      timestamp: Date.now(),
    });

    Alert.alert("성공", "정보 로그가 큐에 추가되었습니다.");
  };

  /**
   * 구독 추가 로그 (비즈니스 로직)
   */
  const handleSubscriptionLog = (): void => {
    logEvent("subscription_add", "HomeScreen", {
      serviceName: "Netflix",
      price: 15900,
      currency: "KRW",
      timestamp: Date.now(),
    });
    Alert.alert("성공", "구독 추가 로그가 전송되었습니다.");
  };

  /**
   * AI 비전 처리 로그 (비즈니스 로직)
   */
  const handleAiVisionLog = (): void => {
    logInfo("ai_vision_success", "AI 비전 처리 성공", "CameraScreen", {
      processingTime: 2500,
      imageSize: "2.1MB",
      retryCount: 1,
      timestamp: Date.now(),
    });
    Alert.alert("성공", "AI 비전 성공 로그가 전송되었습니다.");
  };

  /**
   * TanStack Query를 사용한 즉시 로그 전송
   */
  const handleImmediateLog = (): void => {
    sendLogMutation.mutate({
      logType: "event",
      eventName: "immediate_log_test",
      screenName,
      message: "TanStack Query를 사용한 즉시 로그 전송",
      extraJson: JSON.stringify({
        method: "tanstack_query",
        timestamp: Date.now(),
      }),
    });
  };

  /**
   * 배치 로그 전송 (TanStack Query)
   */
  const handleBatchLog = (): void => {
    const logs = [
      {
        logType: "event" as const,
        eventName: "batch_test_1",
        screenName,
        message: "배치 테스트 로그 1",
      },
      {
        logType: "info" as const,
        eventName: "batch_test_2",
        screenName,
        message: "배치 테스트 로그 2",
        extraJson: JSON.stringify({
          batchIndex: 2,
          timestamp: Date.now(),
        }),
      },
      {
        logType: "event" as const,
        eventName: "batch_test_3",
        screenName,
        message: "배치 테스트 로그 3",
      },
    ];

    sendBatchLogsMutation.mutate(logs);
  };

  /**
   * 통합 에러 처리 테스트
   */
  const handleIntegratedError = async (): Promise<void> => {
    try {
      // 의도적으로 에러 발생
      throw new Error("통합 에러 처리 테스트");
    } catch (error) {
      // 에러 로그 전송
      logError("integrated_error_test", error as Error, screenName, {
        testType: "integrated_error_handling",
        timestamp: Date.now(),
      });

      Alert.alert("에러 처리 완료", "통합 에러 처리 테스트가 완료되었습니다.");
    }
  };

  // ============================================
  // 상태 객체 생성
  // ============================================

  const sendLogStatus = {
    isPending: sendLogMutation.isPending,
    isError: sendLogMutation.isError,
    isSuccess: sendLogMutation.isSuccess,
    error: sendLogMutation.error,
  };

  const sendBatchStatus = {
    isPending: sendBatchLogsMutation.isPending,
    isError: sendBatchLogsMutation.isError,
    isSuccess: sendBatchLogsMutation.isSuccess,
    error: sendBatchLogsMutation.error,
  };

  // ============================================
  // 렌더링
  // ============================================

  return (
    <LoggerTestScreen
      screenName={screenName}
      onEventLog={handleEventLog}
      onErrorLog={handleErrorLog}
      onInfoLog={handleInfoLog}
      onSubscriptionLog={handleSubscriptionLog}
      onAiVisionLog={handleAiVisionLog}
      onImmediateLog={handleImmediateLog}
      onBatchLog={handleBatchLog}
      onIntegratedError={handleIntegratedError}
      sendLogStatus={sendLogStatus}
      sendBatchStatus={sendBatchStatus}
    />
  );
};

export default LoggerTestLogic;
