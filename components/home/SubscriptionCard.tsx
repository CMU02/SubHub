import { Dimensions, Text, TouchableOpacity, View } from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { Subscription } from "../../types/Subscription";
import { getBillingCycleKey } from "../../utils/subscriptionHelpers";
import { useTheme } from "../../context/ThemeProvider";
import { useTranslation } from "../../hooks/useTranslation";
import { getIconById } from "../Icons";
import { _spacing, _borderRadius, clampedSize } from "../../utils/responsive";

// 화면 크기 가져오기
const { width: WIDTH } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _cardPadding = _spacing * 1.67; // 20px → 반응형
const _cardMarginBottom = _spacing * 1.33; // 16px → 반응형
const _cardBorderRadius = _borderRadius * 1.5; // 24px → 반응형
const _iconSize = clampedSize(WIDTH * 0.16, 44, 72); // 64px → 반응형 (최소 44px)
const _deleteButtonSize = clampedSize(WIDTH * 0.08, 32, 44); // 32px → 반응형 (최소 32px)

// Styled Components
const Card = styled(TouchableOpacity)<{ $bgColor: string; $isDark: boolean }>`
  background-color: ${(props) => props.$bgColor};
  border-radius: ${_cardBorderRadius}px;
  padding: ${_cardPadding}px;
  margin-bottom: ${_cardMarginBottom}px;
`;

const CardContent = styled(View)`
  flex-direction: row;
  align-items: center;
`;

const ImageContainer = styled(View)`
  position: relative;
  margin-right: 16px;
`;

const IconContainer = styled(View)<{ $bgColor: string }>`
  width: ${_iconSize}px;
  height: ${_iconSize}px;
  border-radius: ${_borderRadius}px;
  background-color: ${(props) => props.$bgColor};
  justify-content: center;
  align-items: center;
`;

const CategoryBadge = styled(View)`
  position: absolute;
  bottom: -4px;
  right: -4px;
  background-color: #007aff;
  border-radius: 10px;
  padding: 3px 7px;
  max-width: 56px;
`;

const CategoryText = styled(Text)`
  font-size: 9px;
  font-family: Paperlogy-Bold;
  color: #ffffff;
`;

const Info = styled(View)`
  flex: 1;
`;

const TopRow = styled(View)`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
`;

const ServiceName = styled(Text)<{ $color: string }>`
  font-size: 18px;
  font-family: Paperlogy-Bold;
  color: ${(props) => props.$color};
  flex: 1;
  margin-right: 8px;
`;

const DeleteButton = styled(TouchableOpacity)<{ $bgColor: string }>`
  width: ${_deleteButtonSize}px;
  height: ${_deleteButtonSize}px;
  border-radius: ${_deleteButtonSize / 2}px;
  background-color: ${(props) => props.$bgColor};
  justify-content: center;
  align-items: center;
`;

const PriceRow = styled(View)`
  flex-direction: row;
  align-items: baseline;
  margin-bottom: 10px;
`;

const PriceAmount = styled(Text)<{ $color: string }>`
  font-size: 26px;
  font-family: Paperlogy-ExtraBold;
  color: ${(props) => props.$color};
  letter-spacing: -0.5px;
`;

const Currency = styled(Text)<{ $color: string }>`
  font-size: 15px;
  font-family: Paperlogy-SemiBold;
  color: ${(props) => props.$color};
  opacity: 0.5;
  margin-left: 4px;
`;

const BottomRow = styled(View)`
  flex-direction: row;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
`;

const InfoChip = styled(View)<{ $bgColor: string }>`
  background-color: ${(props) => props.$bgColor};
  border-radius: 10px;
  padding: 6px 10px;
  flex-direction: row;
  align-items: center;
`;

const InfoChipText = styled(Text)<{ $color: string }>`
  font-size: 12px;
  font-family: Paperlogy-SemiBold;
  color: ${(props) => props.$color};
  margin-left: 4px;
`;

// Component Props
interface SubscriptionCardProps {
  subscription: Subscription;
  onPress: () => void;
  onDelete: () => void;
  index?: number;
}

export default function SubscriptionCard({
  subscription,
  onPress,
  onDelete,
  index = 0,
}: SubscriptionCardProps) {
  const { theme, isDark } = useTheme();
  const { t } = useTranslation();

  // 카테고리 번역 가져오기
  const getCategoryText = (category: string) => {
    const categoryKey = category.toLowerCase();
    const validCategories = [
      "streaming",
      "music",
      "cloud",
      "productivity",
      "shopping",
      "other",
    ];

    if (validCategories.includes(categoryKey)) {
      return t(`addSubscription.categories.${categoryKey}`);
    }

    // 유효하지 않은 카테고리는 원본 반환
    return category;
  };

  // 카드 배경색 (다크모드에서 약간 더 밝게)
  const cardBgColor = isDark ? "#1C1C1E" : "#FFFFFF";

  // 이미지 플레이스홀더 배경색
  const placeholderBgColor = isDark ? "#2C2C2E" : "#F2F2F7";

  // 정보 칩 배경색 (다크모드에서 더 밝게, 라이트모드에서 더 부드럽게)
  const chipBgColor = isDark ? "#2C2C2E" : "#F5F5F7";

  // 삭제 버튼 배경색
  const deleteBgColor = isDark ? "#3A3A3C" : "#F2F2F7";

  // 삭제 아이콘 색상
  const deleteIconColor = isDark ? "#FF453A" : "#FF3B30";

  return (
    <Card
      $bgColor={cardBgColor}
      $isDark={isDark}
      onPress={onPress}
      activeOpacity={0.7}
      style={{
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDark ? 0.3 : 0.08,
        shadowRadius: 12,
        elevation: 4,
      }}
    >
      <CardContent>
        <ImageContainer>
          <IconContainer $bgColor={subscription.color || placeholderBgColor}>
            {(() => {
              const icon = getIconById(subscription.icon || "play");
              if (icon) {
                const IconComponent = icon.Icon;
                return <IconComponent size={32} color="white" />;
              }
              return <Ionicons name="apps-outline" size={32} color="white" />;
            })()}
          </IconContainer>
          {subscription.category && (
            <CategoryBadge
              style={{
                shadowColor: "#000000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.15,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <CategoryText numberOfLines={1} ellipsizeMode="tail">
                {getCategoryText(subscription.category)}
              </CategoryText>
            </CategoryBadge>
          )}
        </ImageContainer>

        <Info>
          <TopRow>
            <ServiceName $color={theme.text} numberOfLines={1}>
              {subscription.serviceName}
            </ServiceName>
            <DeleteButton $bgColor={deleteBgColor} onPress={onDelete}>
              <Ionicons
                name="trash-outline"
                size={18}
                color={deleteIconColor}
              />
            </DeleteButton>
          </TopRow>

          <PriceRow>
            <PriceAmount $color={theme.text}>
              {subscription.price.toLocaleString()}
            </PriceAmount>
            <Currency $color={theme.text}>{subscription.currency}</Currency>
          </PriceRow>

          <BottomRow>
            <InfoChip $bgColor={chipBgColor}>
              <Ionicons
                name="calendar-outline"
                size={13}
                color={theme.text}
                style={{ opacity: 0.6 }}
              />
              <InfoChipText $color={theme.text}>
                {t(getBillingCycleKey(subscription.billingCycle))}
              </InfoChipText>
            </InfoChip>

            {subscription.paymentDate && (
              <InfoChip $bgColor={chipBgColor}>
                <Ionicons
                  name="time-outline"
                  size={13}
                  color={theme.text}
                  style={{ opacity: 0.6 }}
                />
                <InfoChipText $color={theme.text}>
                  {t("dashboard.monthlyPaymentDay", {
                    day: subscription.paymentDate.toString(),
                  })}
                </InfoChipText>
              </InfoChip>
            )}
          </BottomRow>
        </Info>
      </CardContent>
    </Card>
  );
}
