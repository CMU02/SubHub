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

const InputContainer = styled(View)`
  flex-direction: row;
  align-items: center;
  border-radius: ${_inputBorderRadius}px;
  border-width: 2px;
`;

const InputIcon = styled(View)`
  margin-right: 12px;
  margin-left: ${_inputPaddingHorizontal}px;
`;

const InputField = styled(TextInput)<{
  $bgColor: string;
  $textColor: string;
  $borderColor?: string;
  $hasIcon?: boolean;
}>`
  background-color: ${(props) => props.$bgColor};
  color: ${(props) => props.$textColor};
  font-family: Paperlogy-Regular;
  font-size: 16px;
  padding: ${_inputPaddingVertical}px
    ${(props) => (props.$hasIcon ? 0 : _inputPaddingHorizontal)}px
    ${_inputPaddingVertical}px
    ${(props) => (props.$hasIcon ? 0 : _inputPaddingHorizontal)}px;
  border-radius: ${_inputBorderRadius}px;
  flex: 1;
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
  leftIcon?: ReactNode;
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
  leftIcon,
}: FormFieldProps) => {
  const { isDark, theme } = useTheme();

  return (
    <InfoGroup style={noMarginBottom ? { marginBottom: 0 } : undefined}>
      <Label style={{ color: theme.text }}>{label}</Label>
      {isEditMode ? (
        <InputContainer
          style={{
            backgroundColor: isDark ? "#2C2C2E" : "#F5F5F5",
            borderColor: borderColor ?? (isDark ? "#2C2C2E" : "#F5F5F5"),
          }}
        >
          {leftIcon && <InputIcon>{leftIcon}</InputIcon>}
          <InputField
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={theme.text + "60"}
            $bgColor="transparent"
            $textColor={theme.text}
            $hasIcon={!!leftIcon}
            maxLength={maxLength}
            keyboardType={keyboardType}
            onFocus={onFocus}
            onBlur={onBlur}
          />
        </InputContainer>
      ) : (
        <ValueText style={{ color: theme.text }}>
          {displayValue ?? value}
        </ValueText>
      )}
    </InfoGroup>
  );
};

export default FormField;
