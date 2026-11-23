import { Text, TouchableOpacity, View } from "react-native";
import { styled } from "styled-components";
import { ChevronDown } from "lucide-react-native";
import { useTheme } from "../../context/ThemeProvider";
import { _borderRadius, _spacing } from "../../utils/responsive";
import { ReactNode } from "react";

const _inputPaddingVertical = _spacing;
const _inputPaddingHorizontal = _spacing * 1.33;
const _inputBorderRadius = _borderRadius * 0.5;

const InfoGroup = styled(View)`
  margin-bottom: 16px;
`;

const Label = styled(Text)`
  font-family: Paperlogy-Medium;
  font-size: 14px;
  margin-bottom: 8px;
  opacity: 0.7;
`;

const ValueText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
`;

const PickerButton = styled(TouchableOpacity)<{ $borderColor?: string }>`
  flex-direction: row;
  align-items: center;
  border-radius: ${_inputBorderRadius}px;
  padding: ${_inputPaddingVertical}px ${_inputPaddingHorizontal}px;
  border-width: 2px;
  border-color: ${(props) => props.$borderColor || "transparent"};
`;

const PickerButtonContent = styled(View)`
  flex: 1;
  flex-direction: row;
  align-items: center;
`;

const PickerIcon = styled(View)`
  margin-right: 12px;
`;

const PickerButtonText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
  flex: 1;
`;

interface PickerFieldProps {
  label: string;
  value: string;
  displayValue: string;
  isEditMode: boolean;
  onPress: () => void;
  hasValue?: boolean;
  leftIcon?: ReactNode;
  noMarginBottom?: boolean;
}

const PickerField = ({
  label,
  value,
  displayValue,
  isEditMode,
  onPress,
  hasValue = true,
  leftIcon,
  noMarginBottom,
}: PickerFieldProps) => {
  const { isDark, theme } = useTheme();

  return (
    <InfoGroup style={noMarginBottom ? { marginBottom: 0 } : undefined}>
      <Label style={{ color: theme.text }}>{label}</Label>
      {isEditMode ? (
        <PickerButton
          onPress={onPress}
          style={{ backgroundColor: isDark ? "#2C2C2E" : "#F5F5F5" }}
          $borderColor={isDark ? "#2C2C2E" : "#F5F5F5"}
          activeOpacity={0.7}
        >
          <PickerButtonContent>
            {leftIcon && <PickerIcon>{leftIcon}</PickerIcon>}
            <PickerButtonText
              style={{ color: hasValue ? theme.text : theme.text + "60" }}
            >
              {displayValue}
            </PickerButtonText>
          </PickerButtonContent>
          <ChevronDown size={20} color={theme.text + "60"} />
        </PickerButton>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {leftIcon && <PickerIcon>{leftIcon}</PickerIcon>}
          <ValueText style={{ color: theme.text }}>{displayValue}</ValueText>
        </View>
      )}
    </InfoGroup>
  );
};

export default PickerField;
