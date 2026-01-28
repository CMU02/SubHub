import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  Dimensions,
  TextInput,
} from "react-native";
import { styled } from "styled-components";
import { Check } from "lucide-react-native";

import { useTheme } from "../../context/ThemeProvider";
import { useTranslation } from "../../hooks/useTranslation";
import { clampedSize, _spacing, _borderRadius } from "../../utils/responsive";

// 화면 크기 가져오기
const { width: WIDTH, height: HEIGHT } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _colorButtonSize = clampedSize(WIDTH * 0.14, 44, 64); // 56px → 반응형
const _inputPaddingVertical = _spacing * 1.17; // 14px → 반응형
const _inputPaddingHorizontal = _spacing * 1.33; // 16px → 반응형
const _inputBorderRadius = _borderRadius * 0.75; // 12px → 반응형

const ModalOverlay = styled(View)`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.6);
  justify-content: flex-end;
`;

const ModalContent = styled(View)`
  border-top-left-radius: ${_borderRadius * 1.5}px;
  border-top-right-radius: ${_borderRadius * 1.5}px;
  padding-bottom: 34px;
  max-height: ${HEIGHT * 0.7}px;
`;

const ModalHeader = styled(View)`
  padding: 24px 20px 16px;
  border-bottom-width: 1px;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
`;

const ModalTitle = styled(Text)`
  font-family: Paperlogy-Bold;
  font-size: 20px;
`;

const ModalCloseButton = styled(TouchableOpacity)`
  padding: 8px;
  border-radius: 20px;
`;

const ModalCloseText = styled(Text)`
  font-family: Paperlogy-SemiBold;
  font-size: 16px;
  color: #007aff;
`;

const ColorGrid = styled(View)`
  padding: 20px;
`;

const ColorRow = styled(View)`
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: 16px;
`;

const ColorButton = styled(TouchableOpacity)`
  width: ${_colorButtonSize}px;
  height: ${_colorButtonSize}px;
  border-radius: ${_colorButtonSize / 2}px;
  align-items: center;
  justify-content: center;
`;

const CustomColorSection = styled(View)`
  padding: 0 20px 20px;
  border-top-width: 1px;
  padding-top: 20px;
`;

const CustomColorLabel = styled(Text)`
  font-family: Paperlogy-Medium;
  font-size: 14px;
  margin-bottom: 12px;
`;

const CustomColorInput = styled(TextInput)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
  padding: ${_inputPaddingVertical}px ${_inputPaddingHorizontal}px;
  border-radius: ${_inputBorderRadius}px;
  border-width: 1.5px;
`;

interface ColorSelectionModalProps {
  visible: boolean;
  selectedColor: string;
  customColorInput: string;
  onColorSelect: (color: string) => void;
  onCustomColorChange: (color: string) => void;
  onClose: () => void;
}

const ColorSelectionModal = ({
  visible,
  selectedColor,
  customColorInput,
  onColorSelect,
  onCustomColorChange,
  onClose,
}: ColorSelectionModalProps) => {
  const { isDark, theme } = useTheme();
  const { t } = useTranslation();

  const predefinedColors = [
    ["#007AFF", "#FF3B30", "#34C759", "#FF9500", "#AF52DE"],
    ["#FF2D55", "#5856D6", "#00C7BE", "#FFD60A", "#8E8E93"],
  ];

  const handleCustomColorApply = () => {
    const hexRegex = /^#[0-9A-F]{6}$/i;
    if (hexRegex.test(customColorInput)) {
      onColorSelect(customColorInput);
      onClose();
    } else {
      Alert.alert(t("common.error"), t("design.invalidColorError"));
    }
  };

  const handleColorSelect = (color: string) => {
    onColorSelect(color);
    onCustomColorChange("");
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <ModalOverlay>
        <TouchableOpacity
          style={{ flex: 1 }}
          activeOpacity={1}
          onPress={onClose}
        />
        <ModalContent style={{ backgroundColor: theme.bg }}>
          <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
            <ModalTitle style={{ color: theme.text }}>
              {t("design.selectColorTitle")}
            </ModalTitle>
            <ModalCloseButton onPress={onClose}>
              <ModalCloseText>{t("common.close")}</ModalCloseText>
            </ModalCloseButton>
          </ModalHeader>
          <ScrollView>
            <ColorGrid>
              {predefinedColors.map((colorRow, rowIndex) => (
                <ColorRow key={rowIndex}>
                  {colorRow.map((color) => (
                    <ColorButton
                      key={color}
                      onPress={() => handleColorSelect(color)}
                      style={{
                        backgroundColor: color,
                        borderWidth: selectedColor === color ? 3 : 0,
                        borderColor: theme.text,
                      }}
                    >
                      {selectedColor === color && (
                        <Check size={28} color="white" />
                      )}
                    </ColorButton>
                  ))}
                </ColorRow>
              ))}
            </ColorGrid>
            <CustomColorSection style={{ borderTopColor: theme.text + "20" }}>
              <CustomColorLabel style={{ color: theme.text }}>
                {t("design.customColor")}
              </CustomColorLabel>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <CustomColorInput
                    value={customColorInput}
                    onChangeText={onCustomColorChange}
                    placeholder={t("design.customColorPlaceholder")}
                    placeholderTextColor={theme.text + "50"}
                    style={{
                      backgroundColor: theme.surface,
                      borderColor: theme.text + "20",
                      color: theme.text,
                    }}
                    maxLength={7}
                    autoCapitalize="characters"
                  />
                </View>
                <TouchableOpacity
                  onPress={handleCustomColorApply}
                  style={{
                    backgroundColor: "#007AFF",
                    paddingHorizontal: 20,
                    borderRadius: 12,
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      color: "white",
                      fontFamily: "Paperlogy-SemiBold",
                      fontSize: 16,
                    }}
                  >
                    {t("design.apply")}
                  </Text>
                </TouchableOpacity>
              </View>
            </CustomColorSection>
          </ScrollView>
        </ModalContent>
      </ModalOverlay>
    </Modal>
  );
};

export default ColorSelectionModal;
