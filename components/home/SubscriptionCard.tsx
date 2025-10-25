import { Image, Text, TouchableOpacity, View } from "react-native";
import styled from "styled-components";
import { Ionicons } from "@expo/vector-icons";
import { Subscription } from "../../types/Subscription";
import { getBillingCycleText } from "../../utils/subscriptionHelpers";

// Styled Components
const Card = styled(TouchableOpacity)<{ $isDark: boolean }>`
  background-color: ${(props) => (props.$isDark ? "#1C1C1E" : "#FFFFFF")};
  border-radius: 20px;
  padding: 20px;
  margin-bottom: 16px;
  flex-direction: row;
  align-items: center;
`;

const ImageContainer = styled(View)`
  position: relative;
  margin-right: 16px;
`;

const SubscriptionImage = styled(Image)`
  width: 72px;
  height: 72px;
  border-radius: 16px;
`;

const ImagePlaceholder = styled(View)<{ $isDark: boolean }>`
  width: 72px;
  height: 72px;
  border-radius: 16px;
  background-color: ${(props) => (props.$isDark ? "#2C2C2E" : "#F2F2F7")};
  justify-content: center;
  align-items: center;
`;

const CategoryBadge = styled(View)<{ $isDark: boolean }>`
  position: absolute;
  bottom: -6px;
  right: -6px;
  background-color: ${(props) => (props.$isDark ? "#007AFF" : "#007AFF")};
  border-radius: 12px;
  padding: 4px 8px;
  max-width: 60px;
`;

const CategoryText = styled(Text)`
  font-size: 10px;
  font-family: Paperlogy-SemiBold;
  color: #ffffff;
`;

const Info = styled(View)`
  flex: 1;
`;

const TopRow = styled(View)`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
`;

const ServiceName = styled(Text)<{ $textColor: string }>`
  font-size: 20px;
  font-family: Paperlogy-Bold;
  color: ${(props) => props.$textColor};
  flex: 1;
`;

const DeleteButton = styled(TouchableOpacity)`
  padding: 4px;
`;

const PriceRow = styled(View)`
  flex-direction: row;
  align-items: baseline;
  margin-bottom: 6px;
`;

const PriceAmount = styled(Text)<{ $textColor: string }>`
  font-size: 24px;
  font-family: Paperlogy-ExtraBold;
  color: ${(props) => props.$textColor};
`;

const Currency = styled(Text)<{ $textColor: string }>`
  font-size: 16px;
  font-family: Paperlogy-Medium;
  color: ${(props) => props.$textColor};
  opacity: 0.6;
  margin-left: 4px;
`;

const BottomRow = styled(View)`
  flex-direction: row;
  align-items: center;
`;

const InfoChip = styled(View)<{ $isDark: boolean }>`
  background-color: ${(props) => (props.$isDark ? "#2C2C2E" : "#F2F2F7")};
  border-radius: 8px;
  padding: 6px 10px;
  margin-right: 8px;
  flex-direction: row;
  align-items: center;
`;

const InfoChipText = styled(Text)<{ $textColor: string }>`
  font-size: 13px;
  font-family: Paperlogy-Medium;
  color: ${(props) => props.$textColor};
  margin-left: 4px;
`;

// Component Props
interface SubscriptionCardProps {
  subscription: Subscription;
  isDark: boolean;
  textColor: string;
  onPress: () => void;
  onDelete: () => void;
}

export default function SubscriptionCard({
  subscription,
  isDark,
  textColor,
  onPress,
  onDelete,
}: SubscriptionCardProps) {
  return (
    <Card $isDark={isDark} onPress={onPress} activeOpacity={0.7}>
      <ImageContainer>
        {subscription.imageUrl ? (
          <SubscriptionImage source={{ uri: subscription.imageUrl }} />
        ) : (
          <ImagePlaceholder $isDark={isDark}>
            <Text style={{ fontSize: 32 }}>📱</Text>
          </ImagePlaceholder>
        )}
        {subscription.category && (
          <CategoryBadge $isDark={isDark}>
            <CategoryText numberOfLines={1} ellipsizeMode="tail">
              {subscription.category}
            </CategoryText>
          </CategoryBadge>
        )}
      </ImageContainer>

      <Info>
        <TopRow>
          <ServiceName $textColor={textColor} numberOfLines={1}>
            {subscription.serviceName}
          </ServiceName>
          <DeleteButton onPress={onDelete}>
            <Ionicons
              name="trash-outline"
              size={20}
              color={isDark ? "#FF453A" : "#FF3B30"}
            />
          </DeleteButton>
        </TopRow>

        <PriceRow>
          <PriceAmount $textColor={textColor}>
            {subscription.price.toLocaleString()}
          </PriceAmount>
          <Currency $textColor={textColor}>{subscription.currency}</Currency>
        </PriceRow>

        <BottomRow>
          <InfoChip $isDark={isDark}>
            <Ionicons
              name="calendar-outline"
              size={14}
              color={textColor}
              style={{ opacity: 0.7 }}
            />
            <InfoChipText $textColor={textColor}>
              {getBillingCycleText(subscription.billingCycle)}
            </InfoChipText>
          </InfoChip>

          {subscription.paymentDate && (
            <InfoChip $isDark={isDark}>
              <Ionicons
                name="time-outline"
                size={14}
                color={textColor}
                style={{ opacity: 0.7 }}
              />
              <InfoChipText $textColor={textColor}>
                매월 {subscription.paymentDate}일
              </InfoChipText>
            </InfoChip>
          )}
        </BottomRow>
      </Info>
    </Card>
  );
}
