import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Switch,
  RefreshControl,
} from "react-native";
import { styled } from "styled-components";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Calendar, Bell, BellOff, CreditCard } from "lucide-react-native";
import { useColors } from "../../context/ThemeProvider";
import { useTranslation } from "../../hooks/useTranslation";
import { _spacing, _borderRadius } from "../../utils/responsive";
import {
  UpcomingPaymentsScreenProps,
  UpcomingPaymentItem,
} from "../../types/screens/upcoming-payments";
import Loading from "../../components/Loading";
import EmptyState from "../../components/EmptyState";
import { getIconComponent } from "../../components/Icons";

// 반응형 레이아웃 상수
const _containerPadding = _spacing * 1.33;
const _cardPadding = _spacing * 1.33;
const _cardBorderRadius = _borderRadius;
const _cardMarginBottom = _spacing;

const Container = styled(View)<{ backgroundColor: string }>`
  flex: 1;
  background-color: ${(props) => props.backgroundColor};
`;

const Header = styled(View)`
  padding: ${_containerPadding}px;
  padding-bottom: ${_spacing}px;
`;

const HeaderTitle = styled(Text)`
  font-size: 24px;
  font-family: Paperlogy-Bold;
  margin-bottom: ${_spacing * 0.5}px;
`;

const HeaderSubtitle = styled(Text)`
  font-size: 14px;
  font-family: Paperlogy-Regular;
`;

const NotificationToggle = styled(View)`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: ${_cardPadding}px;
  margin: 0 ${_containerPadding}px ${_spacing}px;
  border-radius: ${_cardBorderRadius}px;
`;

const NotificationInfo = styled(View)`
  flex-direction: row;
  align-items: center;
  gap: ${_spacing}px;
`;

const NotificationText = styled(Text)`
  font-size: 15px;
  font-family: Paperlogy-Medium;
`;

const ListContainer = styled(View)`
  flex: 1;
  padding: 0 ${_containerPadding}px;
`;

const PaymentCard = styled(TouchableOpacity)<{ theme: any }>`
  flex-direction: row;
  align-items: center;
  padding: ${_cardPadding}px;
  border-radius: ${_cardBorderRadius}px;
  margin-bottom: ${_cardMarginBottom}px;
  background-color: ${(props) => props.theme.surface};
`;

const IconContainer = styled(View)<{ bgColor: string }>`
  width: 48px;
  height: 48px;
  border-radius: 24px;
  align-items: center;
  justify-content: center;
  background-color: ${(props) => props.bgColor};
`;

const CardContent = styled(View)`
  flex: 1;
  margin-left: ${_spacing}px;
`;

const ServiceName = styled(Text)`
  font-size: 16px;
  font-family: Paperlogy-SemiBold;
  margin-bottom: 4px;
`;

const PaymentInfo = styled(Text)`
  font-size: 13px;
  font-family: Paperlogy-Regular;
`;

const DaysContainer = styled(View)<{ urgent: boolean; theme: any }>`
  align-items: center;
  padding: ${_spacing * 0.75}px ${_spacing}px;
  border-radius: ${_borderRadius * 0.5}px;
  background-color: ${(props) =>
    props.urgent ? props.theme.error + "20" : props.theme.primary + "20"};
`;

const DaysNumber = styled(Text)<{ urgent: boolean; theme: any }>`
  font-size: 18px;
  font-family: Paperlogy-Bold;
  color: ${(props) => (props.urgent ? props.theme.error : props.theme.primary)};
`;

const DaysLabel = styled(Text)<{ urgent: boolean; theme: any }>`
  font-size: 11px;
  font-family: Paperlogy-Medium;
  color: ${(props) => (props.urgent ? props.theme.error : props.theme.primary)};
`;

const UpcomingPaymentsScreen = ({
  upcomingPayments,
  isLoading,
  onRefresh,
  isRefreshing,
  notificationEnabled,
  onToggleNotification,
  onSubscriptionPress,
}: UpcomingPaymentsScreenProps) => {
  const theme = useColors();
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();

  const formatDate = (date: Date): string => {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${month}월 ${day}일`;
  };

  const formatPrice = (price: number, currency: string): string => {
    return `${price.toLocaleString()} ${currency}`;
  };

  const renderPaymentItem = ({ item }: { item: UpcomingPaymentItem }) => {
    const { subscription, nextPaymentDate, daysUntil } = item;
    const isUrgent = daysUntil <= 1;
    const IconComponent = getIconComponent(subscription.icon || "credit-card");

    return (
      <PaymentCard
        theme={theme}
        onPress={() => onSubscriptionPress(subscription.id)}
        activeOpacity={0.7}
      >
        <IconContainer bgColor={subscription.color || theme.primary + "20"}>
          <IconComponent
            size={24}
            color={subscription.color ? "#FFFFFF" : theme.primary}
          />
        </IconContainer>

        <CardContent>
          <ServiceName style={{ color: theme.text }}>
            {subscription.serviceName}
          </ServiceName>
          <PaymentInfo style={{ color: theme.textSecondary }}>
            {formatDate(nextPaymentDate)} ·{" "}
            {formatPrice(subscription.price, subscription.currency)}
          </PaymentInfo>
        </CardContent>

        <DaysContainer urgent={isUrgent} theme={theme}>
          <DaysNumber urgent={isUrgent} theme={theme}>
            {daysUntil === 0 ? "D-Day" : daysUntil}
          </DaysNumber>
          {daysUntil > 0 && (
            <DaysLabel urgent={isUrgent} theme={theme}>
              일 후
            </DaysLabel>
          )}
        </DaysContainer>
      </PaymentCard>
    );
  };

  if (isLoading) {
    return <Loading />;
  }

  return (
    <Container backgroundColor={theme.bg} style={{ paddingTop: top }}>
      <Header>
        <HeaderTitle style={{ color: theme.text }}>
          {t("upcomingPayments.title")}
        </HeaderTitle>
        <HeaderSubtitle style={{ color: theme.textSecondary }}>
          {t("upcomingPayments.subtitle")}
        </HeaderSubtitle>
      </Header>

      <NotificationToggle style={{ backgroundColor: theme.surface }}>
        <NotificationInfo>
          {notificationEnabled ? (
            <Bell size={20} color={theme.primary} />
          ) : (
            <BellOff size={20} color={theme.muted} />
          )}
          <NotificationText style={{ color: theme.text }}>
            {t("upcomingPayments.notificationToggle")}
          </NotificationText>
        </NotificationInfo>
        <Switch
          value={notificationEnabled}
          onValueChange={onToggleNotification}
          trackColor={{ false: theme.muted, true: theme.primary + "80" }}
          thumbColor={notificationEnabled ? theme.primary : theme.surface}
        />
      </NotificationToggle>

      <ListContainer>
        {upcomingPayments.length === 0 ? (
          <EmptyState
            icon={<Calendar size={48} color={theme.muted} />}
            title={t("upcomingPayments.emptyTitle")}
            description={t("upcomingPayments.emptyDescription")}
          />
        ) : (
          <FlatList
            data={upcomingPayments}
            keyExtractor={(item) => item.subscription.id}
            renderItem={renderPaymentItem}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={onRefresh}
                tintColor={theme.primary}
              />
            }
          />
        )}
      </ListContainer>
    </Container>
  );
};

export default UpcomingPaymentsScreen;
