import { Ionicons } from "@expo/vector-icons";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { Text, TouchableOpacity, View } from "react-native";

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
  font-family: "Paperlogy-SemiBold";
  text-align: center;
  margin-bottom: 2px;
`;
const SubTitle = styled(Text)`
  font-size: 16px;
  text-align: center;
  font-family: "Paperlogy-Regular";
  line-height: 24px;
  margin-bottom: 32px;
`;
const ActionButton = styled(TouchableOpacity)`
  padding: 12px 22px;
  border-radius: 8px;
  border-width: 1px;
  margin-bottom: 12px;
`;
const ActionButtonText = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-SemiBold";
`;

type EmptyStateType = "no-subscriptions";
interface EmptyStateProps {
  type: EmptyStateType;
  onChooseAddSubscription?: () => void;
  onRetry?: () => void;
}
interface IEmptyStateContent {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subTitle: string;
  actionText: string;
  onAction: () => void;
}

export default function EmptyState({
  type,
  onChooseAddSubscription,
  onRetry,
}: EmptyStateProps) {
  const theme = useColors();
  const getEmptyStateContent = () => {
    switch (type) {
      case "no-subscriptions":
        return {
          icon: "list-outline",
          title: "구독 서비스가 없습니다",
          subTitle: "첫 번째 구독 서비스를 추가해보세요",
          actionText: "구독 추가하기",
          onAction: onChooseAddSubscription,
        } as IEmptyStateContent;
    }
  };

  const { actionText, icon, onAction, subTitle, title } =
    getEmptyStateContent();

  return (
    <Container>
      <IconContainer style={{ backgroundColor: theme.muted + "20" }}>
        <Ionicons name={icon} size={64} color={theme.muted} />
      </IconContainer>
      <Title style={{ color: theme.text }}>{title}</Title>
      <SubTitle style={{ color: theme.textSecondary }}>{subTitle}</SubTitle>
      <ActionButton
        style={{ backgroundColor: theme.primary, borderColor: theme.primary }}
        onPress={onAction}
      >
        <ActionButtonText style={{ color: theme.text }}>
          {actionText}
        </ActionButtonText>
      </ActionButton>
    </Container>
  );
}
