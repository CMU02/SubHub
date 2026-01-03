import React from "react";
import { View, Text, TouchableOpacity, Alert, ScrollView } from "react-native";
import { styled } from "styled-components";
import {
  _spacing,
  _borderRadius,
  responsiveHeight,
} from "../../utils/responsive";

// ============================================
// Styled Components
// ============================================

const Container = styled(ScrollView)`
  flex: 1;
  background-color: #f5f5f5;
`;

const ContentContainer = styled(View)`
  padding: ${_spacing * 1.67}px;
  padding-bottom: ${responsiveHeight(0.12)}px;
`;

const Title = styled(Text)`
  font-size: 24px;
  font-weight: bold;
  margin-bottom: ${_spacing * 1.67}px;
  text-align: center;
  color: #333;
`;

const Section = styled(View)`
  margin-bottom: ${_spacing * 2}px;
`;

const SectionTitle = styled(Text)`
  font-size: 18px;
  font-weight: 600;
  margin-bottom: ${_spacing}px;
  color: #444;
`;

const Button = styled(TouchableOpacity)<{ disabled?: boolean }>`
  background-color: ${(props) => (props.disabled ? "#ccc" : "#007bff")};
  padding: ${_spacing * 1.25}px;
  border-radius: ${_borderRadius / 2}px;
  margin-bottom: ${_spacing * 0.83}px;
  align-items: center;
  opacity: ${(props) => (props.disabled ? 0.6 : 1)};
`;

const ButtonText = styled(Text)`
  color: white;
  font-size: 16px;
  font-weight: 600;
`;

const StatusText = styled(Text)<{ type: "success" | "error" | "info" }>`
  font-size: 14px;
  text-align: center;
  margin-top: ${_spacing * 0.83}px;
  color: ${(props) => {
    switch (props.type) {
      case "success":
        return "#28a745";
      case "error":
        return "#dc3545";
      case "info":
        return "#666";
      default:
        return "#666";
    }
  }};
`;

// ============================================
// Component Interface
// ============================================

interface LoggerTestScreenProps {
  screenName?: string;
  onEventLog: () => void;
  onErrorLog: () => void;
  onInfoLog: () => void;
  onSubscriptionLog: () => void;
  onAiVisionLog: () => void;
  onImmediateLog: () => void;
  onBatchLog: () => void;
  onIntegratedError: () => Promise<void>;
  sendLogStatus: {
    isPending: boolean;
    isError: boolean;
    isSuccess: boolean;
    error?: Error | null;
  };
  sendBatchStatus: {
    isPending: boolean;
    isError: boolean;
    isSuccess: boolean;
    error?: Error | null;
  };
}

// ============================================
// Component
// ============================================

const LoggerTestScreen: React.FC<LoggerTestScreenProps> = ({
  screenName = "LoggerTestScreen",
  onEventLog,
  onErrorLog,
  onInfoLog,
  onSubscriptionLog,
  onAiVisionLog,
  onImmediateLog,
  onBatchLog,
  onIntegratedError,
  sendLogStatus,
  sendBatchStatus,
}) => {
  return (
    <Container showsVerticalScrollIndicator={false}>
      <ContentContainer>
        <Title>로거 테스트</Title>

        {/* 큐 기반 로그 전송 섹션 */}
        <Section>
          <SectionTitle>큐 기반 로그 전송</SectionTitle>

          <Button onPress={onEventLog}>
            <ButtonText>이벤트 로그 (큐)</ButtonText>
          </Button>

          <Button onPress={onErrorLog}>
            <ButtonText>에러 로그 (큐)</ButtonText>
          </Button>

          <Button onPress={onInfoLog}>
            <ButtonText>정보 로그 (큐)</ButtonText>
          </Button>
        </Section>

        {/* 비즈니스 로직 로그 섹션 */}
        <Section>
          <SectionTitle>비즈니스 로직 로그</SectionTitle>

          <Button onPress={onSubscriptionLog}>
            <ButtonText>구독 추가 로그</ButtonText>
          </Button>

          <Button onPress={onAiVisionLog}>
            <ButtonText>AI 비전 로그</ButtonText>
          </Button>
        </Section>

        {/* TanStack Query 기반 즉시 전송 섹션 */}
        <Section>
          <SectionTitle>즉시 전송 (TanStack Query)</SectionTitle>

          <Button onPress={onImmediateLog} disabled={sendLogStatus.isPending}>
            <ButtonText>
              {sendLogStatus.isPending ? "전송 중..." : "즉시 로그 전송"}
            </ButtonText>
          </Button>

          <Button onPress={onBatchLog} disabled={sendBatchStatus.isPending}>
            <ButtonText>
              {sendBatchStatus.isPending ? "전송 중..." : "배치 로그 전송"}
            </ButtonText>
          </Button>
        </Section>

        {/* 통합 테스트 섹션 */}
        <Section>
          <SectionTitle>통합 테스트</SectionTitle>

          <Button onPress={onIntegratedError}>
            <ButtonText>통합 에러 처리 테스트</ButtonText>
          </Button>
        </Section>

        {/* 상태 표시 */}
        {sendLogStatus.isError && (
          <StatusText type="error">
            로그 전송 실패: {sendLogStatus.error?.message}
          </StatusText>
        )}

        {sendLogStatus.isSuccess && (
          <StatusText type="success">로그 전송 성공!</StatusText>
        )}

        {sendBatchStatus.isError && (
          <StatusText type="error">
            배치 로그 전송 실패: {sendBatchStatus.error?.message}
          </StatusText>
        )}

        {sendBatchStatus.isSuccess && (
          <StatusText type="success">배치 로그 전송 성공!</StatusText>
        )}
      </ContentContainer>
    </Container>
  );
};

export default LoggerTestScreen;
