import { View, Text, TouchableOpacity } from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../../context/ThemeProvider";
import { useTranslation } from "../../hooks/useTranslation";

// Styled Components
const Container = styled(View)`
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: 64px 32px;
`;

const IconContainer = styled(View)`
  width: 120px;
  height: 120px;
  border-radius: 60px;
  align-items: center;
  justify-content: center;
  margin-bottom: 24px;
`;

const Title = styled(Text)`
  font-size: 20px;
  font-family: Paperlogy-SemiBold;
  text-align: center;
  margin-bottom: 8px;
`;

const Subtitle = styled(Text)`
  font-size: 16px;
  text-align: center;
  font-family: Paperlogy-Regular;
  line-height: 24px;
  margin-bottom: 32px;
`;

const ActionButton = styled(TouchableOpacity)`
  padding: 16px 32px;
  border-radius: 12px;
  flex-direction: row;
  align-items: center;
  shadow-color: #007aff;
  shadow-offset: 0px 2px;
  shadow-opacity: 0.2;
  shadow-radius: 4px;
  elevation: 3;
`;

const ActionButtonText = styled(Text)`
  font-size: 16px;
  font-family: Paperlogy-SemiBold;
  color: white;
  margin-left: 8px;
`;

interface EmptyReviewStateProps {
  onManualInput: () => void;
}

export default function EmptyReviewState({
  onManualInput,
}: EmptyReviewStateProps) {
  const theme = useColors();
  const { t } = useTranslation();

  return (
    <Container>
      <IconContainer style={{ backgroundColor: theme.muted + "20" }}>
        <Ionicons name="document-text-outline" size={64} color={theme.muted} />
      </IconContainer>
      <Title style={{ color: theme.text }}>{t("bulkImport.emptyState")}</Title>
      <Subtitle style={{ color: theme.textSecondary }}>
        {t("bulkImport.emptyStateDescription")}
      </Subtitle>
      <ActionButton
        onPress={onManualInput}
        style={{ backgroundColor: "#007AFF" }}
        accessibilityLabel={t("bulkImport.manualInput")}
        accessibilityHint="구독 정보를 직접 입력하는 화면으로 이동합니다"
        accessibilityRole="button"
      >
        <Ionicons name="create-outline" size={20} color="white" />
        <ActionButtonText>{t("bulkImport.manualInput")}</ActionButtonText>
      </ActionButton>
    </Container>
  );
}
