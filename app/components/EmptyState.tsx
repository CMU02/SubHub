import { List } from "lucide-react-native";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { Text, TouchableOpacity, View, Dimensions } from "react-native";
import { useTranslation } from "../hooks/useTranslation";
import { _spacing, _borderRadius, clampedSize } from "../utils/responsive";

// 화면 크기 가져오기
const { width: WIDTH } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _containerPaddingVertical = _spacing * 5.33; // 64px → 반응형
const _containerPaddingHorizontal = _spacing * 2.67; // 32px → 반응형
const _iconContainerSize = clampedSize(WIDTH * 0.3, 100, 140); // 120px → 반응형
const _iconContainerMarginBottom = _spacing * 2; // 24px → 반응형
const _subtitleMarginBottom = _spacing * 2.67; // 32px → 반응형
const _buttonPaddingVertical = _spacing; // 12px → 반응형
const _buttonPaddingHorizontal = _spacing * 1.83; // 22px → 반응형
const _buttonBorderRadius = _borderRadius * 0.5; // 8px → 반응형
const _buttonMarginBottom = _spacing; // 12px → 반응형

const Container = styled(View)`
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: ${_containerPaddingVertical}px ${_containerPaddingHorizontal}px;
`;
const IconContainer = styled(View)`
  width: ${_iconContainerSize}px;
  height: ${_iconContainerSize}px;
  border-radius: ${_iconContainerSize / 2}px;
  align-items: center;
  justify-content: center;
  margin-bottom: ${_iconContainerMarginBottom}px;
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
  margin-bottom: ${_subtitleMarginBottom}px;
`;
const ActionButton = styled(TouchableOpacity)`
  padding: ${_buttonPaddingVertical}px ${_buttonPaddingHorizontal}px;
  border-radius: ${_buttonBorderRadius}px;
  border-width: 1px;
  margin-bottom: ${_buttonMarginBottom}px;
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
  icon: React.ComponentType<{ size: number; color: string }>;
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
  const { t } = useTranslation();

  const getEmptyStateContent = () => {
    switch (type) {
      case "no-subscriptions":
        return {
          icon: List,
          title: t("emptyState.noSubscriptions.title"),
          subTitle: t("emptyState.noSubscriptions.subtitle"),
          actionText: t("emptyState.noSubscriptions.action"),
          onAction: onChooseAddSubscription,
        } as IEmptyStateContent;
    }
  };

  const {
    actionText,
    icon: IconComponent,
    onAction,
    subTitle,
    title,
  } = getEmptyStateContent();

  return (
    <Container>
      <IconContainer style={{ backgroundColor: theme.muted + "20" }}>
        <IconComponent size={64} color={theme.muted} />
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
