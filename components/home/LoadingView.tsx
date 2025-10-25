import { View, ActivityIndicator } from "react-native";
import styled from "styled-components";
import Header from "./Header";

const Container = styled(View)`
  flex: 1;
`;

const LoadingContainer = styled(View)`
  flex: 1;
  justify-content: center;
  align-items: center;
`;

interface LoadingViewProps {
  backgroundColor: string;
}

export default function LoadingView({ backgroundColor }: LoadingViewProps) {
  return (
    <Container style={{ backgroundColor }}>
      <Header />
      <LoadingContainer>
        <ActivityIndicator size="large" color="#007AFF" />
      </LoadingContainer>
    </Container>
  );
}
