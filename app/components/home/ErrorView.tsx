import { View, Text, TouchableOpacity } from "react-native";
import styled from "styled-components";
import Header from "./Header";

const Container = styled(View)`
  flex: 1;
`;

const ErrorContainer = styled(View)`
  flex: 1;
  justify-content: center;
  align-items: center;
  padding: 20px;
`;

const ErrorText = styled(Text)`
  font-size: 16px;
  text-align: center;
  margin-bottom: 20px;
  font-family: Paperlogy-Regular;
`;

const RetryButton = styled(TouchableOpacity)`
  background-color: #007aff;
  padding: 12px 24px;
  border-radius: 8px;
`;

const RetryButtonText = styled(Text)`
  color: white;
  font-size: 16px;
  font-family: Paperlogy-Medium;
`;

interface ErrorViewProps {
  backgroundColor: string;
  textColor: string;
  errorMessage: string;
  onRetry: () => void;
}

export default function ErrorView({
  backgroundColor,
  textColor,
  errorMessage,
  onRetry,
}: ErrorViewProps) {
  return (
    <Container style={{ backgroundColor }}>
      <Header />
      <ErrorContainer>
        <ErrorText style={{ color: textColor }}>{errorMessage}</ErrorText>
        <RetryButton onPress={onRetry}>
          <RetryButtonText>다시 시도</RetryButtonText>
        </RetryButton>
      </ErrorContainer>
    </Container>
  );
}
