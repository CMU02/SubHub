import styled from "styled-components";
import { useColors } from "../../context/ThemeProvider";
import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import { Colors } from "../../types/Theme";

const Container = styled(View)<{ theme: Colors }>`
  flex: 1;
  justify-content: center;
  align-items: center;
  padding: 32px;
  background-color: ${({ theme }) => theme.bg};
`;
const Title = styled(Text)<{ theme: Colors }>`
  font-size: 24px;
  font-family: "Paperlogy-Bold";
  text-align: "center";
  margin-bottom: 16px;
  color: ${({ theme }) => theme.text};
`;
const Message = styled(Text)<{ theme: Colors }>`
  font-size: 16px;
  font-family: "Paperlogy-Regular";
  text-align: center;
  line-height: 24px;
  margin-bottom: 32px;
  color: ${({ theme }) => theme.textSecondary};
`;
const PermissionButton = styled(TouchableOpacity)`
  padding: 16px 32px;
  border-radius: 12px;
`;
const ButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Bold";
  color: white;
`;

interface PermissionScreenProps {
  type: "loading" | "denied";
  onRequestPermission?: () => void;
}

export default function PermissionScreen({
  type,
  onRequestPermission,
}: PermissionScreenProps) {
  const theme = useColors();

  if (type === "loading") {
    return (
      <Container style={{ backgroundColor: theme.bg }}>
        <Title style={{ color: theme.text }}>카메라 준비 중...</Title>
      </Container>
    );
  }

  return (
    <Container theme={theme}>
      <Ionicons
        name="camera-outline"
        size={80}
        color={theme.muted}
        style={{ marginBottom: 24 }}
      />
      <Title theme={theme}>카메라 권한이 필요해요.</Title>
      <Message theme={theme}>
        구독 정보를 인식하기 위해{"\n"}카메라 접근 권한을 허용해주세요.
      </Message>
      {onRequestPermission && (
        <PermissionButton
          onPress={onRequestPermission}
          style={{ backgroundColor: theme.primary }}
        >
          <ButtonText>권한 허용하기</ButtonText>
        </PermissionButton>
      )}
    </Container>
  );
}
