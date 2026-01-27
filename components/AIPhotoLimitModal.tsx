import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import styled from "styled-components";
import { Camera, Play } from "lucide-react-native";
import { useColors } from "../context/ThemeProvider";
import { useTranslation } from "../hooks/useTranslation";
import { _spacing, _borderRadius } from "../utils/responsive";

const { width: WIDTH } = Dimensions.get("window");

const _modalBorderRadius = _borderRadius * 1.5;
const _modalPadding = _spacing * 2;
const _buttonPadding = _spacing * 1.33;

const ModalOverlay = styled(Pressable)`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: center;
  align-items: center;
  padding: 20px;
`;

const ModalContainer = styled(View)<{ theme: any }>`
  width: ${WIDTH * 0.85}px;
  border-radius: ${_modalBorderRadius}px;
  padding: ${_modalPadding}px;
  background-color: ${(props) => props.theme.bg};
`;

const IconContainer = styled(View)<{ theme: any }>`
  width: 64px;
  height: 64px;
  border-radius: 32px;
  background-color: ${(props) => props.theme.primary}20;
  justify-content: center;
  align-items: center;
  align-self: center;
  margin-bottom: ${_spacing * 1.5}px;
`;

const Title = styled(Text)<{ theme: any }>`
  font-family: Paperlogy-Bold;
  font-size: 20px;
  color: ${(props) => props.theme.text};
  text-align: center;
  margin-bottom: ${_spacing}px;
`;

const Message = styled(Text)<{ theme: any }>`
  font-family: Paperlogy-Regular;
  font-size: 15px;
  color: ${(props) => props.theme.textSecondary};
  text-align: center;
  line-height: 22px;
  margin-bottom: ${_spacing * 2}px;
`;

const ButtonContainer = styled(View)`
  gap: ${_spacing}px;
`;

const PrimaryButton = styled(TouchableOpacity)<{ theme: any }>`
  flex-direction: row;
  align-items: center;
  justify-content: center;
  padding: ${_buttonPadding}px;
  border-radius: ${_borderRadius}px;
  background-color: ${(props) => props.theme.primary};
  gap: 8px;
`;

const SecondaryButton = styled(TouchableOpacity)<{ theme: any }>`
  flex-direction: row;
  align-items: center;
  justify-content: center;
  padding: ${_buttonPadding}px;
  border-radius: ${_borderRadius}px;
  background-color: ${(props) => props.theme.surface};
  border-width: 1px;
  border-color: ${(props) => props.theme.border};
  gap: 8px;
`;

const AdLimitInfo = styled(View)<{ theme: any }>`
  background-color: ${(props) => props.theme.surface};
  border-radius: ${_borderRadius}px;
  padding: ${_spacing}px;
  margin-bottom: ${_spacing * 1.5}px;
  border-width: 1px;
  border-color: ${(props) => props.theme.border};
`;

const AdLimitText = styled(Text)<{ theme: any }>`
  font-family: Paperlogy-Medium;
  font-size: 14px;
  color: ${(props) => props.theme.textSecondary};
  text-align: center;
`;

const AdLimitCount = styled(Text)<{ theme: any }>`
  font-family: Paperlogy-Bold;
  font-size: 16px;
  color: ${(props) => props.theme.primary};
  text-align: center;
  margin-top: 4px;
`;

const ButtonText = styled(Text)`
  font-family: Paperlogy-SemiBold;
  font-size: 16px;
`;

const DisabledButton = styled(TouchableOpacity)<{ theme: any }>`
  flex-direction: row;
  align-items: center;
  justify-content: center;
  padding: ${_buttonPadding}px;
  border-radius: ${_borderRadius}px;
  background-color: ${(props) => props.theme.surface};
  border-width: 1px;
  border-color: ${(props) => props.theme.border};
  gap: 8px;
  opacity: 0.5;
`;

interface AIPhotoLimitModalProps {
  visible: boolean;
  onClose: () => void;
  onWatchAd: () => void;
  onManualInput: () => void;
  isAdLoading?: boolean;
  canWatchAd?: boolean;
  dailyAdCount?: number;
  maxDailyAdCount?: number;
}

export default function AIPhotoLimitModal({
  visible,
  onClose,
  onWatchAd,
  onManualInput,
  isAdLoading = false,
  canWatchAd = true,
  dailyAdCount = 0,
  maxDailyAdCount = 3,
}: AIPhotoLimitModalProps) {
  const theme = useColors();
  const { t } = useTranslation();

  const remainingAds = maxDailyAdCount - dailyAdCount;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <ModalOverlay onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <ModalContainer theme={theme}>
            <IconContainer theme={theme}>
              <Camera size={32} color={theme.primary} />
            </IconContainer>

            <Title theme={theme}>{t("aiPhoto.noCountTitle")}</Title>
            <Message theme={theme}>{t("aiPhoto.noCountMessage")}</Message>

            {/* 일일 광고 시청 제한 정보 */}
            <AdLimitInfo theme={theme}>
              <AdLimitText theme={theme}>
                {t("aiPhoto.dailyAdAvailable")}
              </AdLimitText>
              <AdLimitCount theme={theme}>
                {remainingAds} / {maxDailyAdCount}
              </AdLimitCount>
            </AdLimitInfo>

            <ButtonContainer>
              {canWatchAd ? (
                <PrimaryButton
                  theme={theme}
                  onPress={onWatchAd}
                  disabled={isAdLoading}
                  activeOpacity={0.8}
                >
                  {isAdLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Play size={20} color="#FFFFFF" fill="#FFFFFF" />
                      <ButtonText style={{ color: "#FFFFFF" }}>
                        {t("aiPhoto.watchAdButton")}
                      </ButtonText>
                    </>
                  )}
                </PrimaryButton>
              ) : (
                <DisabledButton theme={theme} disabled>
                  <Play size={20} color={theme.textSecondary} />
                  <ButtonText style={{ color: theme.textSecondary }}>
                    {t("aiPhoto.dailyAdComplete")}
                  </ButtonText>
                </DisabledButton>
              )}

              <SecondaryButton
                theme={theme}
                onPress={onManualInput}
                activeOpacity={0.8}
              >
                <ButtonText style={{ color: theme.text }}>
                  {t("aiPhoto.manualInputButton")}
                </ButtonText>
              </SecondaryButton>
            </ButtonContainer>
          </ModalContainer>
        </Pressable>
      </ModalOverlay>
    </Modal>
  );
}
