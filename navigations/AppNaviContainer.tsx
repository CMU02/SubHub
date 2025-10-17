import { NavigationContainer } from "@react-navigation/native";
import { View, ActivityIndicator } from "react-native";
import styled from "styled-components/native";
import MainStack from "./MainStack";
import AuthStack from "./AuthStack";
import { useAuth } from "../context/AuthProvider";
import { useColors } from "../context/ThemeProvider";

const LoadingContainer = styled(View)`
  flex: 1;
  justify-content: center;
  align-items: center;
`;

export default function AppNaviContainer() {
  const { user, loading } = useAuth();
  const theme = useColors();

  // 로딩 상태 처리 (세션 확인 중)
  if (loading) {
    return (
      <LoadingContainer style={{ backgroundColor: theme.bg }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </LoadingContainer>
    );
  }

  return (
    <NavigationContainer>
      {user ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
}
