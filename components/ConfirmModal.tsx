import { Modal, View, Text, TouchableOpacity, Dimensions } from "react-native";
import { styled } from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { _spacing, _borderRadius } from "../utils/responsive";

const { width: WIDTH } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _modalWidth = WIDTH * 0.85;
const _modalPadding = _spacing * 2;
const _buttonPadding = _spacing * 1.25;
const _buttonGap = _spacing;

const Overlay = styled(View)`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: center;
  align-items: center;
`;

const ModalContainer = styled(View)<{ bgColor: string }>`
  width: ${_modalWidth}px;
  background-color: ${(props) => props.bgColor};
  border-radius: ${_borderRadius}px;
  padding: ${_modalPadding}px;
`;

const Title = styled(Text)`
  font-size: 18px;
  font-family: Paperlogy-Bold;
  text-align: center;
  margin-bottom: ${_spacing}px;
`;

const Message = styled(Text)`
  font-size: 15px;
  font-family: Paperlogy-Regular;
  text-align: center;
  line-height: 22px;
  margin-bottom: ${_spacing * 2}px;
`;

const ButtonContainer = styled(View)`
  flex-direction: row;
  gap: ${_buttonGap}px;
`;

const Button = styled(TouchableOpacity)<{ bgColor: string; flex?: number }>`
  flex: ${(props) => props.flex || 1};
  padding: ${_buttonPadding}px;
  border-radius: ${_borderRadius * 0.5}px;
  background-color: ${(props) => props.bgColor};
  align-items: center;
`;

const ButtonText = styled(Text)`
  font-size: 15px;
  font-family: Paperlogy-SemiBold;
`;

export interface ConfirmModalButton {
  text: string;
  onPress: () => void;
  style?: "default" | "cancel" | "destructive";
}

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  buttons: ConfirmModalButton[];
  onClose?: () => void;
}

const ConfirmModal = ({
  visible,
  title,
  message,
  buttons,
  onClose,
}: ConfirmModalProps) => {
  const theme = useColors();

  const getButtonColors = (style?: "default" | "cancel" | "destructive") => {
    switch (style) {
      case "destructive":
        return { bg: theme.error, text: "#FFFFFF" };
      case "cancel":
        return { bg: theme.muted + "30", text: theme.text };
      default:
        return { bg: theme.primary, text: "#FFFFFF" };
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Overlay>
        <ModalContainer bgColor={theme.surface}>
          <Title style={{ color: theme.text }}>{title}</Title>
          <Message style={{ color: theme.textSecondary }}>{message}</Message>
          <ButtonContainer>
            {buttons.map((button, index) => {
              const colors = getButtonColors(button.style);
              return (
                <Button
                  key={index}
                  bgColor={colors.bg}
                  onPress={button.onPress}
                  activeOpacity={0.8}
                >
                  <ButtonText style={{ color: colors.text }}>
                    {button.text}
                  </ButtonText>
                </Button>
              );
            })}
          </ButtonContainer>
        </ModalContainer>
      </Overlay>
    </Modal>
  );
};

export default ConfirmModal;
