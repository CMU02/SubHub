import { ScrollView, Text, TouchableOpacity, View, Modal } from "react-native";
import { styled } from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeProvider";
import { _borderRadius } from "../../utils/responsive";

const ModalOverlay = styled(View)`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.6);
  justify-content: flex-end;
`;

const ModalContent = styled(View)`
  border-top-left-radius: ${_borderRadius * 1.5}px;
  border-top-right-radius: ${_borderRadius * 1.5}px;
  padding-bottom: 34px;
  max-height: 60%;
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

const OptionButton = styled(TouchableOpacity)`
  padding: 18px 20px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`;

const OptionText = styled(Text)`
  font-family: Paperlogy-Regular;
  font-size: 16px;
  flex: 1;
`;

const Divider = styled(View)`
  height: 1px;
  opacity: 0.1;
`;

interface SelectOption {
  value: string;
  label: string;
}

interface SelectModalProps {
  visible: boolean;
  title: string;
  options: SelectOption[];
  selectedValue: string;
  onSelect: (value: string) => void;
  onClose: () => void;
  closeText: string;
}

const SelectModal = ({
  visible,
  title,
  options,
  selectedValue,
  onSelect,
  onClose,
  closeText,
}: SelectModalProps) => {
  const { isDark, theme } = useTheme();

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
        <ModalContent
          style={{ backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF" }}
        >
          <ModalHeader style={{ borderBottomColor: theme.text + "20" }}>
            <ModalTitle style={{ color: theme.text }}>{title}</ModalTitle>
            <ModalCloseButton onPress={onClose}>
              <ModalCloseText>{closeText}</ModalCloseText>
            </ModalCloseButton>
          </ModalHeader>
          <ScrollView>
            {options.map((item, index) => (
              <View key={item.value}>
                <OptionButton
                  onPress={() => {
                    onSelect(item.value);
                    onClose();
                  }}
                  activeOpacity={0.7}
                >
                  <OptionText
                    style={{
                      color: theme.text,
                      fontFamily:
                        selectedValue === item.value
                          ? "Paperlogy-SemiBold"
                          : "Paperlogy-Regular",
                    }}
                  >
                    {item.label}
                  </OptionText>
                  {selectedValue === item.value && (
                    <Ionicons
                      name="checkmark-circle"
                      size={24}
                      color="#007AFF"
                    />
                  )}
                </OptionButton>
                {index < options.length - 1 && (
                  <Divider style={{ backgroundColor: theme.text }} />
                )}
              </View>
            ))}
          </ScrollView>
        </ModalContent>
      </ModalOverlay>
    </Modal>
  );
};

export default SelectModal;
