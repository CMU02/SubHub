import React from "react";
import { Modal, ActivityIndicator, View, Text } from "react-native";
import { styled } from "styled-components";
import { useColors } from "../context/ThemeProvider";

const ModalOverlay = styled(View)<{ bgColor: string }>`
  flex: 1;
  background-color: ${(props) => props.bgColor};
  justify-content: center;
  align-items: center;
`;

const LoadingContainer = styled(View)<{ bgColor: string; borderColor: string }>`
  background-color: ${(props) => props.bgColor};
  border-radius: 16px;
  padding: 32px;
  align-items: center;
  margin: 24px;
  border-width: 1px;
  border-color: ${(props) => props.borderColor};
`;

const LoadingText = styled(Text)<{ color: string }>`
  color: ${(props) => props.color};
  font-size: 16px;
  font-family: Paperlogy-Medium;
  margin-top: 16px;
  text-align: center;
`;

const LoadingSubText = styled(Text)<{ color: string }>`
  color: ${(props) => props.color};
  font-size: 14px;
  font-family: Paperlogy-Regular;
  margin-top: 8px;
  text-align: center;
  opacity: 0.7;
`;

interface OCRLoadingModalProps {
  visible: boolean;
  title: string;
  subtitle?: string;
}

const OCRLoadingModal: React.FC<OCRLoadingModalProps> = ({
  visible,
  title,
  subtitle,
}) => {
  const theme = useColors();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <ModalOverlay bgColor={`${theme.bg}E6`}>
        <LoadingContainer bgColor={theme.bg} borderColor={theme.border}>
          <ActivityIndicator size="large" color={theme.primary} />
          <LoadingText color={theme.text}>{title}</LoadingText>
          {subtitle && (
            <LoadingSubText color={theme.text}>{subtitle}</LoadingSubText>
          )}
        </LoadingContainer>
      </ModalOverlay>
    </Modal>
  );
};

export default OCRLoadingModal;
