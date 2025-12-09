import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
  Platform,
  Dimensions,
} from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../../context/ThemeProvider";
import { useTranslation } from "../../hooks/useTranslation";
import * as Haptics from "expo-haptics";
import { _spacing, _borderRadius, clampedSize } from "../../utils/responsive";

// 화면 크기 가져오기
const { width: WIDTH } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _bottomSheetBorderRadius = _borderRadius * 1.5; // 24px → 반응형
const _bottomSheetPadding = _spacing * 2; // 24px → 반응형
const _handleBarWidth = WIDTH * 0.1; // 40px → 반응형
const _iconContainerSize = clampedSize(WIDTH * 0.12, 44, 56); // 48px → 반응형 (최소 44px)
const _optionCardPadding = _spacing * 1.33; // 16px → 반응형

const ModalOverlay = styled(Pressable)`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: flex-end;
`;

const BottomSheetContainer = styled(View)<{ theme: any }>`
  background-color: ${(props) => props.theme.bg};
  border-top-left-radius: ${_bottomSheetBorderRadius}px;
  border-top-right-radius: ${_bottomSheetBorderRadius}px;
  padding: ${_bottomSheetPadding}px;
  padding-bottom: 40px;
`;

const HandleBar = styled(View)`
  width: ${_handleBarWidth}px;
  height: 4px;
  background-color: rgba(128, 128, 128, 0.3);
  border-radius: 2px;
  align-self: center;
  margin-bottom: 20px;
`;

const Title = styled(Text)<{ theme: any }>`
  font-family: Paperlogy-SemiBold;
  font-size: 20px;
  color: ${(props) => props.theme.text};
  margin-bottom: 20px;
`;

const OptionCard = styled(TouchableOpacity)<{ theme: any }>`
  flex-direction: row;
  align-items: center;
  padding: ${_optionCardPadding}px;
  border-radius: ${_borderRadius}px;
  background-color: ${(props) => props.theme.surface};
  margin-bottom: ${_spacing}px;
  border-width: 1px;
  border-color: ${(props) => props.theme.border};
`;

const IconContainer = styled(View)<{ theme: any }>`
  width: ${_iconContainerSize}px;
  height: ${_iconContainerSize}px;
  border-radius: ${_iconContainerSize / 2}px;
  background-color: ${(props) => props.theme.primary}20;
  justify-content: center;
  align-items: center;
  margin-right: ${_optionCardPadding}px;
`;

const OptionContent = styled(View)`
  flex: 1;
  flex-direction: row;
  align-items: center;
`;

const OptionTitle = styled(Text)<{ theme: any }>`
  font-family: Paperlogy-Medium;
  font-size: 16px;
  color: ${(props) => props.theme.text};
  flex-shrink: 1;
`;

const Badge = styled(View)<{ theme: any }>`
  background-color: ${(props) => props.theme.primary};
  padding: 4px 8px;
  border-radius: 6px;
  margin-left: 8px;
  flex-shrink: 0;
`;

const BadgeText = styled(Text)`
  font-family: Paperlogy-Medium;
  font-size: 11px;
  color: white;
`;

interface AddMethodBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectBulkImport: () => void;
  onSelectCamera: () => void;
  onSelectManual: () => void;
}

// 옵션 카드 컴포넌트
function OptionCardItem({
  theme,
  onPress,
  icon,
  title,
  badge,
  accessibilityLabel,
  accessibilityHint,
}: {
  theme: any;
  onPress: () => void;
  icon: string;
  title: string;
  badge?: string;
  accessibilityLabel: string;
  accessibilityHint: string;
}) {
  return (
    <OptionCard
      theme={theme}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
    >
      <IconContainer theme={theme}>
        <Ionicons name={icon as any} size={24} color="#007AFF" />
      </IconContainer>
      <OptionContent>
        <OptionTitle theme={theme}>{title}</OptionTitle>
        {badge && (
          <Badge theme={theme}>
            <BadgeText>{badge}</BadgeText>
          </Badge>
        )}
      </OptionContent>
      <Ionicons name="chevron-forward" size={20} color={theme.text} />
    </OptionCard>
  );
}

export default function AddMethodBottomSheet({
  visible,
  onClose,
  onSelectBulkImport,
  onSelectCamera,
  onSelectManual,
}: AddMethodBottomSheetProps) {
  const theme = useColors();
  const { t } = useTranslation();

  // 햅틱 피드백을 포함한 핸들러
  const handleBulkImport = () => {
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onSelectBulkImport();
  };

  const handleCamera = () => {
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onSelectCamera();
  };

  const handleManual = () => {
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onSelectManual();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <ModalOverlay onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <BottomSheetContainer theme={theme}>
            <HandleBar />
            <Title theme={theme}>{t("addMethod.title")}</Title>

            {/* 스크린샷으로 가져오기 (권장) */}
            <OptionCardItem
              theme={theme}
              onPress={handleBulkImport}
              icon="images-outline"
              title={t("addMethod.bulkImport")}
              badge={t("addMethod.bulkImportBadge")}
              accessibilityLabel={t("addMethod.bulkImport")}
              accessibilityHint="여러 장의 스크린샷을 선택하여 구독 정보를 자동으로 추출합니다"
            />

            {/* 사진 촬영 */}
            <OptionCardItem
              theme={theme}
              onPress={handleCamera}
              icon="camera-outline"
              title={t("addMethod.camera")}
              accessibilityLabel={t("addMethod.camera")}
              accessibilityHint="카메라로 영수증이나 청구서를 촬영하여 구독 정보를 추출합니다"
            />

            {/* 직접 입력 */}
            <OptionCardItem
              theme={theme}
              onPress={handleManual}
              icon="create-outline"
              title={t("addMethod.manual")}
              accessibilityLabel={t("addMethod.manual")}
              accessibilityHint="구독 정보를 직접 입력합니다"
            />
          </BottomSheetContainer>
        </Pressable>
      </ModalOverlay>
    </Modal>
  );
}
