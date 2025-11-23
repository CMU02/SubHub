import { Modal, View, Text, TouchableOpacity, Animated } from "react-native";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";

const ModalOverlay = styled(View)<{ bgColor: string }>`
  flex: 1;
  background-color: ${(props) => props.bgColor};
  justify-content: center;
  align-items: center;
  padding: 24px;
`;

const ModalContent = styled(Animated.View)<{ bgColor: string }>`
  background-color: ${(props) => props.bgColor};
  border-radius: 20px;
  padding: 32px 24px;
  width: 100%;
  max-width: 340px;
  align-items: center;
`;

const IconContainer = styled(View)<{ bgColor: string }>`
  width: 64px;
  height: 64px;
  border-radius: 32px;
  background-color: ${(props) => props.bgColor};
  justify-content: center;
  align-items: center;
  margin-bottom: 20px;
`;

const Title = styled(Text)<{ color: string }>`
  font-size: 20px;
  font-family: Paperlogy-Bold;
  color: ${(props) => props.color};
  text-align: center;
  margin-bottom: 12px;
`;

const Message = styled(Text)<{ color: string }>`
  font-size: 15px;
  font-family: Paperlogy-Regular;
  color: ${(props) => props.color};
  text-align: center;
  line-height: 22px;
  opacity: 0.8;
  margin-bottom: 28px;
`;

const ButtonContainer = styled(View)`
  width: 100%;
  gap: 12px;
`;

const PrimaryButton = styled(TouchableOpacity)<{ bgColor: string }>`
  background-color: ${(props) => props.bgColor};
  padding: 16px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
`;

const SecondaryButton = styled(TouchableOpacity)<{
  bgColor: string;
  borderColor: string;
}>`
  background-color: ${(props) => props.bgColor};
  border-width: 1.5px;
  border-color: ${(props) => props.borderColor};
  padding: 16px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
`;

const PrimaryButtonText = styled(Text)<{ color: string }>`
  font-size: 16px;
  font-family: Paperlogy-SemiBold;
  color: ${(props) => props.color};
`;

const SecondaryButtonText = styled(Text)<{ color: string }>`
  font-size: 16px;
  font-family: Paperlogy-Medium;
  color: ${(props) => props.color};
`;

interface OCRFailureModalProps {
  visible: boolean;
  title: string;
  message: string;
  primaryButtonText: string;
  secondaryButtonText: string;
  onPrimaryPress: () => void;
  onSecondaryPress: () => void;
}

/**
 * OCR 실패 시 표시되는 사용자 친화적인 모달
 */
export default function OCRFailureModal({
  visible,
  title,
  message,
  primaryButtonText,
  secondaryButtonText,
  onPrimaryPress,
  onSecondaryPress,
}: OCRFailureModalProps) {
  const theme = useColors();
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // 모달이 나타날 때 애니메이션
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // 모달이 사라질 때 초기화
      scaleAnim.setValue(0);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
    >
      <ModalOverlay bgColor="rgba(0, 0, 0, 0.5)">
        <ModalContent
          bgColor={theme.surface}
          style={{
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 12,
            elevation: 8,
          }}
        >
          <IconContainer bgColor={`${theme.error}15`}>
            <Ionicons name="alert-circle" size={36} color={theme.error} />
          </IconContainer>

          <Title color={theme.text}>{title}</Title>
          <Message color={theme.text}>{message}</Message>

          <ButtonContainer>
            <PrimaryButton bgColor={theme.primary} onPress={onPrimaryPress}>
              <PrimaryButtonText color="#FFFFFF">
                {primaryButtonText}
              </PrimaryButtonText>
            </PrimaryButton>

            <SecondaryButton
              bgColor="transparent"
              borderColor={theme.border}
              onPress={onSecondaryPress}
            >
              <SecondaryButtonText color={theme.text}>
                {secondaryButtonText}
              </SecondaryButtonText>
            </SecondaryButton>
          </ButtonContainer>
        </ModalContent>
      </ModalOverlay>
    </Modal>
  );
}
