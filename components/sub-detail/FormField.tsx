import { Text, TextInput, View, ViewStyle } from "react-native";
import { styled } from "styled-components";
import { _borderRadius, _spacing } from "../../utils/responsive";
import { useTheme } from "../../context/ThemeProvider";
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

const InputField = styled(TextInput)<{
  $bgColor: string;
  $textColor: string;
  $borderColor?: string;
}>`
  background-color: ${(props) => props.$bgColor};
  color: ${(props) => props.$textColor};
  font-family: Paperlogy-Regular;
  font-size: 16px;
  padding: ${_inputPaddingVertical}px ${_inputPaddingHorizontal}px;
  border-radius: ${_inputBorderRadius}px;
  border-width: 2px;
  border-color: ${(props) => props.$borderColor || props.$bgColor};
`;

interface FormFieldProps {
  label: string;
  value: string;
  displayValue?: string;
  isEditMode: boolean;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  maxLength?: number;
  keyboardType?: "default" | "numeric";
  borderColor?: string;
  onFocus?: () => void;
  onBlur?: () => void;
  noMarginBottom?: boolean;
}

const FormField = ({
  label,
  value,
  displayValue,
  isEditMode,
  onChangeText,
  placeholder,
  maxLength,
  keyboardType = "default",
  borderColor,
  onFocus,
  onBlur,
  noMarginBottom,
}: FormFieldProps) => {
  const { isDark, theme } = useTheme();

  return (
    <InfoGroup style={noMarginBottom ? { marginBottom: 0 } : undefined}>
      <Label style={{ color: theme.text }}>{label}</Label>
      {isEditMode ? (
        <InputField
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.text + "60"}
          $bgColor={isDark ? "#2C2C2E" : "#F5F5F5"}
          $textColor={theme.text}
          $borderColor={borderColor ?? (isDark ? "#2C2C2E" : "#F5F5F5")}
          maxLength={maxLength}
          keyboardType={keyboardType}
          onFocus={onFocus}
          onBlur={onBlur}
        />
      ) : (
        <ValueText style={{ color: theme.text }}>
          {displayValue ?? value}
        </ValueText>
      )}
    </InfoGroup>
  );
};

export default FormField;
