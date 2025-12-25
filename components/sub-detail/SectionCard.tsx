import { Text, View } from "react-native";
import { styled } from "styled-components";
import { useTheme } from "../../context/ThemeProvider";
import { _borderRadius, _spacing } from "../../utils/responsive";
import { ReactNode } from "react";
import { ShadowStyle } from "../../types/screens/sub-detail";

const _sectionPadding = _spacing * 1.67;
const _sectionMarginBottom = _spacing * 1.33;

const CardContainer = styled(View)`
  border-radius: ${_borderRadius}px;
  padding: ${_sectionPadding}px;
  margin-bottom: ${_sectionMarginBottom}px;
`;

const SectionTitle = styled(Text)`
  font-family: Paperlogy-Bold;
  font-size: 18px;
  margin-bottom: 16px;
`;

interface SectionCardProps {
  title: string;
  children: ReactNode;
  shadowStyle: ShadowStyle;
}

const SectionCard = ({ title, children, shadowStyle }: SectionCardProps) => {
  const { isDark, theme } = useTheme();

  return (
    <CardContainer
      style={{
        backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF",
        ...shadowStyle,
      }}
    >
      <SectionTitle style={{ color: theme.text }}>{title}</SectionTitle>
      {children}
    </CardContainer>
  );
};

export default SectionCard;
