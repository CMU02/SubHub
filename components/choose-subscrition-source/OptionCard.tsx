import { Ionicons } from "@expo/vector-icons";
import styled from "styled-components";
import { useColors } from "../../context/ThemeProvider";
import { Text, TouchableOpacity, View } from "react-native";

const Card = styled(TouchableOpacity)`
  border-radius: 16px;
  padding: 25px;
  margin-bottom: 16px;
  border-width: 1px;
`;
const IconContainer = styled(View)`
  width: 56px;
  height: 56px;
  border-radius: 28px;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
`;
const Title = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-Bold";
  margin-bottom: 8px;
`;
const Description = styled(Text)`
  font-size: 12px;
  font-family: "Paperlogy-Regular";
  line-height: 18px;
  text-align: left;
`;
const Badge = styled(View)`
  position: absolute;
  top: 16px;
  right: 16px;
  padding: 5px 10px;
  border-radius: 15px;
`;
const BadgeText = styled(Text)`
  font-size: 12px;
  font-family: "Paperlogy-Medium";
`;

interface OptionCardProps {
  title: string;
  description: string;
  iconName: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  onPress: () => void;
  badge?: string;
  badgeColor?: string;
}

export default function OptionCard({
  description,
  iconColor,
  iconName,
  onPress,
  title,
  badge,
  badgeColor,
}: OptionCardProps) {
  const theme = useColors();

  return (
    <Card
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.border,
      }}
      onPress={onPress}
    >
      {badge && (
        <Badge style={{ backgroundColor: badgeColor || theme.primary }}>
          <BadgeText>{badge}</BadgeText>
        </Badge>
      )}
      <IconContainer style={{ backgroundColor: iconColor + "20" }}>
        <Ionicons name={iconName} size={28} color={iconColor} />
      </IconContainer>
      <Title style={{ color: theme.text }}>{title}</Title>
      <Description style={{ color: theme.textSecondary }}>
        {description}
      </Description>
    </Card>
  );
}
