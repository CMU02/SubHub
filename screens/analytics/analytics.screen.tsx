import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Dimensions,
  TouchableOpacity,
} from "react-native";
import { styled } from "styled-components";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { useCallback, useMemo } from "react";
import { PieChart, BarChart } from "react-native-gifted-charts";
import { TrendingUp, PieChartIcon, ChevronLeft } from "lucide-react-native";
import { useColors } from "../../context/ThemeProvider";
import { useTranslation } from "../../hooks/useTranslation";
import { _spacing, _borderRadius } from "../../utils/responsive";
import {
  AnalyticsScreenProps,
  CategoryExpense,
} from "../../types/screens/analytics";
import Loading from "../../components/Loading";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// 반응형 레이아웃 상수
const _containerPadding = _spacing * 1.33;
const _cardPadding = _spacing * 1.33;
const _cardBorderRadius = _borderRadius;
const _cardMarginBottom = _spacing * 1.5;

const Container = styled(View)<{ backgroundColor: string }>`
  flex: 1;
  background-color: ${(props) => props.backgroundColor};
`;

const Header = styled(View)`
  padding: ${_containerPadding}px;
  padding-bottom: ${_spacing}px;
`;

const HeaderRow = styled(View)`
  flex-direction: row;
  align-items: center;
  margin-bottom: ${_spacing * 0.5}px;
`;

const BackButton = styled(TouchableOpacity)`
  width: 44px;
  height: 44px;
  align-items: center;
  justify-content: center;
  margin-left: -${_spacing}px;
`;

const HeaderTitle = styled(Text)`
  font-size: 24px;
  font-family: Paperlogy-Bold;
  flex: 1;
`;

const HeaderSubtitle = styled(Text)`
  font-size: 14px;
  font-family: Paperlogy-Regular;
  margin-left: ${44 - _spacing}px;
`;

const ContentContainer = styled(ScrollView)`
  flex: 1;
  padding: 0 ${_containerPadding}px;
`;

const Card = styled(View)<{ bgColor: string }>`
  background-color: ${(props) => props.bgColor};
  border-radius: ${_cardBorderRadius}px;
  padding: ${_cardPadding}px;
  margin-bottom: ${_cardMarginBottom}px;
`;

const CardHeader = styled(View)`
  flex-direction: row;
  align-items: center;
  margin-bottom: ${_spacing}px;
`;

const CardTitle = styled(Text)`
  font-size: 16px;
  font-family: Paperlogy-SemiBold;
  margin-left: ${_spacing * 0.75}px;
`;

const TotalContainer = styled(View)`
  flex-direction: row;
  justify-content: space-between;
  margin-bottom: ${_spacing * 1.5}px;
`;

const TotalItem = styled(View)`
  flex: 1;
  align-items: center;
`;

const TotalLabel = styled(Text)`
  font-size: 12px;
  font-family: Paperlogy-Regular;
  margin-bottom: 4px;
`;

const TotalAmount = styled(Text)`
  font-size: 20px;
  font-family: Paperlogy-Bold;
`;

const ChartContainer = styled(View)`
  align-items: center;
  margin-top: ${_spacing}px;
  margin-bottom: ${_spacing}px;
`;

const LegendContainer = styled(View)`
  margin-top: ${_spacing}px;
`;

const LegendItem = styled(View)`
  flex-direction: row;
  align-items: center;
  margin-bottom: ${_spacing * 0.75}px;
`;

const LegendColor = styled(View)<{ color: string }>`
  width: 12px;
  height: 12px;
  border-radius: 6px;
  background-color: ${(props) => props.color};
  margin-right: ${_spacing * 0.75}px;
`;

const LegendText = styled(Text)`
  flex: 1;
  font-size: 13px;
  font-family: Paperlogy-Regular;
`;

const LegendAmount = styled(Text)`
  font-size: 13px;
  font-family: Paperlogy-Medium;
`;

const LegendPercentage = styled(Text)`
  font-size: 12px;
  font-family: Paperlogy-Regular;
  width: 45px;
  text-align: right;
`;

const EmptyContainer = styled(View)`
  align-items: center;
  justify-content: center;
  padding: ${_spacing * 4}px;
`;

const EmptyText = styled(Text)`
  font-size: 14px;
  font-family: Paperlogy-Regular;
  text-align: center;
`;

// 바 차트 상단 라벨 컴포넌트 (성능 최적화를 위해 외부 분리)
const BarTopLabel = ({
  amount,
  textColor,
}: {
  amount: number;
  textColor: string;
}) => (
  <Text
    style={{
      color: textColor,
      fontSize: 10,
      fontFamily: "Paperlogy-Regular",
    }}
  >
    {amount > 0 ? `${Math.round(amount / 1000)}K` : ""}
  </Text>
);

// 파이 차트 중앙 라벨 컴포넌트 (성능 최적화를 위해 외부 분리)
const PieCenterLabel = ({
  totalText,
  count,
  textColor,
  textSecondaryColor,
}: {
  totalText: string;
  count: number;
  textColor: string;
  textSecondaryColor: string;
}) => (
  <View style={{ alignItems: "center" }}>
    <Text
      style={{
        color: textSecondaryColor,
        fontSize: 12,
        fontFamily: "Paperlogy-Regular",
      }}
    >
      {totalText}
    </Text>
    <Text
      style={{
        color: textColor,
        fontSize: 16,
        fontFamily: "Paperlogy-Bold",
      }}
    >
      {count}
    </Text>
  </View>
);

// 범례 아이템 컴포넌트 (성능 최적화를 위해 외부 분리)
const LegendItemRow = ({
  item,
  textColor,
  textSecondaryColor,
  formatCurrency,
}: {
  item: CategoryExpense;
  textColor: string;
  textSecondaryColor: string;
  formatCurrency: (amount: number) => string;
}) => (
  <LegendItem>
    <LegendColor color={item.color} />
    <LegendText style={{ color: textColor }}>
      {item.category} ({item.count})
    </LegendText>
    <LegendAmount style={{ color: textColor }}>
      {formatCurrency(item.amount)}
    </LegendAmount>
    <LegendPercentage style={{ color: textSecondaryColor }}>
      {item.percentage}%
    </LegendPercentage>
  </LegendItem>
);

const AnalyticsScreen = ({
  subscriptions,
  isLoading,
  onRefresh,
  isRefreshing,
  selectedCurrency,
  totalMonthly,
  totalYearly,
  categoryData,
  monthlyData,
}: AnalyticsScreenProps) => {
  const theme = useColors();
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
  const navigation = useNavigation();

  // 뒤로가기 핸들러 (메모이제이션)
  const handleGoBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  // 통화 포맷팅 (메모이제이션)
  const formatCurrency = useCallback(
    (amount: number): string => {
      return `${amount.toLocaleString()} ${selectedCurrency}`;
    },
    [selectedCurrency],
  );

  // 파이 차트 데이터 변환 (메모이제이션)
  const pieData = useMemo(
    () =>
      categoryData.map((item) => ({
        value: item.amount,
        color: item.color,
        text: `${item.percentage}%`,
        focused: item.percentage > 30,
      })),
    [categoryData],
  );

  // 바 차트 데이터 변환 (메모이제이션)
  const barData = useMemo(
    () =>
      monthlyData.map((item) => ({
        value: item.amount,
        label: item.label,
        frontColor: theme.primary,
        topLabelComponent: () => (
          <BarTopLabel amount={item.amount} textColor={theme.textSecondary} />
        ),
      })),
    [monthlyData, theme.primary, theme.textSecondary],
  );

  // 파이 차트 중앙 라벨 렌더러 (메모이제이션)
  const renderCenterLabel = useCallback(
    () => (
      <PieCenterLabel
        totalText={t("analytics.total")}
        count={categoryData.length}
        textColor={theme.text}
        textSecondaryColor={theme.textSecondary}
      />
    ),
    [t, categoryData.length, theme.text, theme.textSecondary],
  );

  if (isLoading) {
    return <Loading />;
  }

  const hasData = subscriptions.length > 0;

  return (
    <Container backgroundColor={theme.bg} style={{ paddingTop: top }}>
      <Header>
        <HeaderRow>
          <BackButton onPress={handleGoBack}>
            <ChevronLeft size={28} color={theme.text} />
          </BackButton>
          <HeaderTitle style={{ color: theme.text }}>
            {t("analytics.title")}
          </HeaderTitle>
        </HeaderRow>
        <HeaderSubtitle style={{ color: theme.textSecondary }}>
          {t("analytics.subtitle")}
        </HeaderSubtitle>
      </Header>

      <ContentContainer
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
          />
        }
        contentContainerStyle={{ paddingBottom: _spacing * 4 }}
      >
        {/* 총 지출 요약 */}
        <Card bgColor={theme.surface}>
          <TotalContainer>
            <TotalItem>
              <TotalLabel style={{ color: theme.textSecondary }}>
                {t("analytics.monthlyTotal")}
              </TotalLabel>
              <TotalAmount style={{ color: theme.primary }}>
                {formatCurrency(totalMonthly)}
              </TotalAmount>
            </TotalItem>
            <TotalItem>
              <TotalLabel style={{ color: theme.textSecondary }}>
                {t("analytics.yearlyTotal")}
              </TotalLabel>
              <TotalAmount style={{ color: theme.text }}>
                {formatCurrency(totalYearly)}
              </TotalAmount>
            </TotalItem>
          </TotalContainer>
        </Card>

        {/* 카테고리별 지출 (파이 차트) */}
        <Card bgColor={theme.surface}>
          <CardHeader>
            <PieChartIcon size={20} color={theme.primary} />
            <CardTitle style={{ color: theme.text }}>
              {t("analytics.categoryBreakdown")}
            </CardTitle>
          </CardHeader>

          {hasData && categoryData.length > 0 ? (
            <>
              <ChartContainer>
                <PieChart
                  data={pieData}
                  donut
                  radius={SCREEN_WIDTH * 0.25}
                  innerRadius={SCREEN_WIDTH * 0.15}
                  centerLabelComponent={renderCenterLabel}
                />
              </ChartContainer>

              <LegendContainer>
                {categoryData.map((item) => (
                  <LegendItemRow
                    key={item.category}
                    item={item}
                    textColor={theme.text}
                    textSecondaryColor={theme.textSecondary}
                    formatCurrency={formatCurrency}
                  />
                ))}
              </LegendContainer>
            </>
          ) : (
            <EmptyContainer>
              <EmptyText style={{ color: theme.textSecondary }}>
                {t("analytics.noData")}
              </EmptyText>
            </EmptyContainer>
          )}
        </Card>

        {/* 월별 지출 추이 (바 차트) */}
        <Card bgColor={theme.surface}>
          <CardHeader>
            <TrendingUp size={20} color={theme.primary} />
            <CardTitle style={{ color: theme.text }}>
              {t("analytics.monthlyTrend")}
            </CardTitle>
          </CardHeader>

          {hasData && monthlyData.length > 0 ? (
            <ChartContainer>
              <BarChart
                data={barData}
                barWidth={22}
                spacing={12}
                roundedTop
                xAxisThickness={1}
                yAxisThickness={0}
                xAxisColor={theme.muted}
                yAxisTextStyle={{
                  color: theme.textSecondary,
                  fontSize: 10,
                  fontFamily: "Paperlogy-Regular",
                }}
                xAxisLabelTextStyle={{
                  color: theme.textSecondary,
                  fontSize: 10,
                  fontFamily: "Paperlogy-Regular",
                }}
                noOfSections={4}
                maxValue={
                  Math.max(...monthlyData.map((d) => d.amount)) * 1.2 || 100
                }
                width={
                  SCREEN_WIDTH - _containerPadding * 2 - _cardPadding * 2 - 50
                }
                height={150}
                isAnimated
                disableScroll
              />
            </ChartContainer>
          ) : (
            <EmptyContainer>
              <EmptyText style={{ color: theme.textSecondary }}>
                {t("analytics.noData")}
              </EmptyText>
            </EmptyContainer>
          )}
        </Card>
      </ContentContainer>
    </Container>
  );
};

export default AnalyticsScreen;
