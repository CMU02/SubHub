import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import styled from "styled-components";
import { useColors } from "../context/ThemeProvider";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "../hooks/useTranslation";

const ModalOverlay = styled(View)`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: flex-end;
`;

const ModalContent = styled(View)`
  border-top-left-radius: 24px;
  border-top-right-radius: 24px;
  padding: 24px;
  max-height: 80%;
`;

const Header = styled(View)`
  margin-bottom: 20px;
`;

const Title = styled(Text)`
  font-size: 24px;
  font-family: "Paperlogy-Bold";
  margin-bottom: 8px;
`;

const Subtitle = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  line-height: 20px;
`;

const ContentScroll = styled(ScrollView)`
  max-height: 300px;
  margin-bottom: 20px;
`;

const SectionTitle = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
  margin-top: 16px;
  margin-bottom: 8px;
`;

const Paragraph = styled(Text)`
  font-size: 14px;
  font-family: "Paperlogy-Regular";
  line-height: 22px;
  margin-bottom: 12px;
`;

const CheckboxContainer = styled(TouchableOpacity)`
  flex-direction: row;
  align-items: center;
  padding: 16px;
  border-radius: 12px;
  margin-bottom: 12px;
`;

const CheckboxBox = styled(View)`
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border-width: 2px;
  justify-content: center;
  align-items: center;
  margin-right: 12px;
`;

const CheckboxText = styled(Text)`
  font-size: 15px;
  font-family: "Paperlogy-Medium";
  flex: 1;
`;

const LinkText = styled(Text)`
  font-size: 15px;
  font-family: "Paperlogy-Medium";
  text-decoration: underline;
`;

const ButtonContainer = styled(View)`
  gap: 12px;
`;

const Button = styled(TouchableOpacity)`
  height: 52px;
  border-radius: 12px;
  justify-content: center;
  align-items: center;
`;

const ButtonText = styled(Text)`
  font-size: 16px;
  font-family: "Paperlogy-SemiBold";
`;

interface AgreementModalProps {
  visible: boolean;
  onAgree: () => void;
  onViewTerms: () => void;
  onViewPrivacy: () => void;
  loading?: boolean;
}

export default function AgreementModal({
  visible,
  onAgree,
  onViewTerms,
  onViewPrivacy,
  loading = false,
}: AgreementModalProps) {
  const theme = useColors();
  const { t } = useTranslation();
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [agreedToPrivacy, setAgreedToPrivacy] = useState(false);

  const allAgreed = agreedToTerms && agreedToPrivacy;

  const handleAgree = () => {
    if (allAgreed && !loading) {
      onAgree();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        // 약관 동의 전에는 모달을 닫을 수 없음
      }}
    >
      <ModalOverlay
        onStartShouldSetResponder={() => true}
        onResponderRelease={(e) => {
          // 오버레이 클릭 시 아무 동작도 하지 않음 (모달 닫기 방지)
          e.stopPropagation();
        }}
      >
        <ModalContent style={{ backgroundColor: theme.bg }}>
          <Header>
            <Title style={{ color: theme.text }}>{t("agreement.title")}</Title>
            <Subtitle style={{ color: theme.textSecondary }}>
              {t("agreement.subtitle")}
            </Subtitle>
          </Header>

          <ContentScroll showsVerticalScrollIndicator={false}>
            <SectionTitle style={{ color: theme.text }}>
              {t("agreement.requiredSection")}
            </SectionTitle>
            <Paragraph style={{ color: theme.textSecondary }}>
              {t("agreement.requiredDescription")}
            </Paragraph>
          </ContentScroll>

          <CheckboxContainer
            style={{ backgroundColor: theme.surface }}
            onPress={() => setAgreedToTerms(!agreedToTerms)}
            disabled={loading}
          >
            <CheckboxBox
              style={{
                borderColor: agreedToTerms ? theme.primary : theme.border,
                backgroundColor: agreedToTerms ? theme.primary : "transparent",
              }}
            >
              {agreedToTerms && (
                <Ionicons name="checkmark" size={16} color={theme.primaryFg} />
              )}
            </CheckboxBox>
            <CheckboxText style={{ color: theme.text }}>
              {
                t("agreement.agreeToTerms", {
                  link: "",
                }).split("{{link}}")[0]
              }
              <LinkText
                style={{ color: theme.primary }}
                onPress={(e) => {
                  e.stopPropagation();
                  onViewTerms();
                }}
              >
                {t("agreement.termsLink")}
              </LinkText>
              {
                t("agreement.agreeToTerms", {
                  link: "",
                }).split("{{link}}")[1]
              }
            </CheckboxText>
          </CheckboxContainer>

          <CheckboxContainer
            style={{ backgroundColor: theme.surface }}
            onPress={() => setAgreedToPrivacy(!agreedToPrivacy)}
            disabled={loading}
          >
            <CheckboxBox
              style={{
                borderColor: agreedToPrivacy ? theme.primary : theme.border,
                backgroundColor: agreedToPrivacy
                  ? theme.primary
                  : "transparent",
              }}
            >
              {agreedToPrivacy && (
                <Ionicons name="checkmark" size={16} color={theme.primaryFg} />
              )}
            </CheckboxBox>
            <CheckboxText style={{ color: theme.text }}>
              {
                t("agreement.agreeToPrivacy", {
                  link: "",
                }).split("{{link}}")[0]
              }
              <LinkText
                style={{ color: theme.primary }}
                onPress={(e) => {
                  e.stopPropagation();
                  onViewPrivacy();
                }}
              >
                {t("agreement.privacyLink")}
              </LinkText>
              {
                t("agreement.agreeToPrivacy", {
                  link: "",
                }).split("{{link}}")[1]
              }
            </CheckboxText>
          </CheckboxContainer>

          <ButtonContainer>
            <Button
              style={{
                backgroundColor: allAgreed ? theme.primary : theme.muted,
              }}
              onPress={handleAgree}
              disabled={!allAgreed || loading}
            >
              {loading ? (
                <ActivityIndicator color={theme.primaryFg} />
              ) : (
                <ButtonText
                  style={{
                    color: allAgreed ? theme.primaryFg : theme.textSecondary,
                  }}
                >
                  {t("agreement.agreeButton")}
                </ButtonText>
              )}
            </Button>
          </ButtonContainer>
        </ModalContent>
      </ModalOverlay>
    </Modal>
  );
}
