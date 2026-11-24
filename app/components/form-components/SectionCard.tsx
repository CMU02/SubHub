import { Text, View } from "react-native";
import { styled } from "styled-components";
import { useTheme } from "../../context/ThemeProvider";
import { _borderRadius, _spacing } from "../../utils/responsive";
import { ReactNode } from "react";

// 카드 그림자 (v1 상세 화면 타입이 지워져 여기로 옮김)
type ShadowStyle = {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
};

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
  shadowStyle?: ShadowStyle;
}

const SectionCard = ({ title, children, shadowStyle }: SectionCardProps) => {
  const { isDark, theme } = useTheme();

  const defaultShadowStyle = {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  };

  return (
    <CardContainer
      style={{
        backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF",
        ...(shadowStyle || defaultShadowStyle),
      }}
    >
      <SectionTitle style={{ color: theme.text }}>{title}</SectionTitle>
      {children}
    </CardContainer>
  );
};

export default SectionCard;
