// 분석 (DESIGN.md "Analytics Shares")
// "분석" → 큰 제목이 곧 결론 "상위 3개가 지출의 70%예요" → "한 달 ₩81,680 · 연간 ₩980,160" (+ 환율 안내)
// → 구독별 | 카테고리별 → 비율 막대 카드 → 비싼 순 목록
// 금액은 서로 비교할 수 있게 모두 표시 통화의 한 달 금액. 원래 금액이 다르면 그 아래에 작게 씀
import { useIsFocused, useScrollToTop } from "@react-navigation/native";
import { useEffect, useRef, useState } from "react";
import { Platform, ScrollView, type ScrollViewInstance, Text, View } from "react-native";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AddMethodSheet from "../../components/AddMethodSheet";
import AIPhotoLimitSheet from "../../components/AIPhotoLimitSheet";
import AnalyticsEmptyCard from "../../components/AnalyticsEmptyCard";
import Button from "../../components/Button";
import CategoryRow, { CategoryTile, FoldedTile } from "../../components/CategoryRow";
import IconTile from "../../components/IconTile";
import InlineTitleBar from "../../components/InlineTitleBar";
import ListGroup from "../../components/ListGroup";
import Segmented from "../../components/Segmented";
import ShareChart from "../../components/ShareChart";
import SubscriptionRow from "../../components/SubscriptionRow";
import {
  buildShareChart,
  type CategoryRank,
  type Ranking,
  type ShareChart as ShareChartModel,
  type SubscriptionRank,
} from "../../domain/analytics";
import { type DisplayCurrency, formatMoney } from "../../domain/money";
import type { AddSubscriptionFlow } from "../../hooks/useAddSubscriptionFlow";
import { useTranslation } from "../../hooks/useTranslation";
import { useBottomContentPadding } from "../../navigations/tabBarInset";
import { andParticle, subjectParticle } from "../../utils/koreanParticle";
import { spokenMoney, totalsFxNote } from "../../utils/subscriptionLabels";
import type { AnalyticsData } from "./useAnalyticsData";

const IS_ANDROID = Platform.OS === "android";

// 개발 빌드에서 맨 아래로 스크롤해 보는 확인용 플래그
const DEV_SCROLL_TO_END: boolean = __DEV__ ? require("./devSample").DEV_SCROLL_TO_END : false;

// 큰 제목이 다 가려지는 스크롤 위치: 위 여백 4 + "분석" 24 + 큰 제목 두 줄 68
const TITLE_BOTTOM = 96;

export type AnalyticsView = "subscription" | "category";

type T = (key: string, params?: Record<string, string>) => string;

interface AnalyticsScreenProps {
  data: AnalyticsData;
  view: AnalyticsView;
  onChangeView: (view: AnalyticsView) => void;
  onOpenSubscription: (subscriptionId: string) => void;
  add: AddSubscriptionFlow;
}

const categoryLabel = (item: CategoryRank, t: T): string =>
  item.known ? t(`addSubscription.categories.${item.category}`) : item.category;

const countText = (count: number, t: T) =>
  t(count === 1 ? "analytics.countOne" : "analytics.count", { count: String(count) });

/**
 * 인사이트 문장 (도메인이 고른 n·비율로 만듦)
 * - 구독별: "상위 3개가 지출의 70%예요" / n=1이면 "가장 비싼 구독이 지출의 72%예요"
 * - 카테고리별 n≤2: 이름으로 "생산성과 스트리밍이 70%예요".
 *   한국어에서 이름 끝이 한글이 아니면(직접 입력한 영문 등) 조사를 고를 수 없어 "상위 n개 카테고리가 …"로 말함
 */
const insightText = (
  view: AnalyticsView,
  ranking: Ranking<SubscriptionRank> | Ranking<CategoryRank>,
  t: T,
  locale: string,
): string | undefined => {
  const insight = ranking.insight;
  if (!insight) return undefined;
  const count = String(insight.count);
  const percent = String(insight.percent);
  if (view === "subscription") {
    return insight.count === 1
      ? t("analytics.insightTopOne", { percent })
      : t("analytics.insightTop", { count, percent });
  }
  const names = (ranking.items as CategoryRank[])
    .slice(0, insight.count)
    .map((item) => categoryLabel(item, t));
  if (names.length <= 2) {
    const [first, second] = names;
    const subject = locale === "ko" ? subjectParticle(names[names.length - 1]) : "";
    const and = locale === "ko" && second ? andParticle(first) : "";
    if (subject != null && and != null) {
      return second
        ? t("analytics.insightCategoryTwo", { first, second, and, subject, percent })
        : t("analytics.insightCategoryOne", { first, subject, percent });
    }
  }
  return insight.count === 1
    ? t("analytics.insightCategoryTopOne", { percent })
    : t("analytics.insightCategoryTop", { count, percent });
};

/** 금액 아래 줄: 실제로 결제하는 금액이 한 달 금액과 다를 때 "$20.00" / "연 ₩240,000" */
const billedAmount = (item: SubscriptionRank, display: DisplayCurrency, t: T) => {
  const amount = formatMoney(item.subscription.price, item.currency);
  if (item.cycle !== "monthly") {
    return t(item.cycle === "yearly" ? "analytics.perYear" : "analytics.perWeek", { amount });
  }
  return item.currency === display ? undefined : amount;
};

/** 묶음 금액 한 문장: "상위 3개 57,400원, 나머지 3개 24,280원" */
const chartA11y = (
  { leading, rest }: Pick<ShareChartModel<SubscriptionRank>, "leading" | "rest">,
  display: DisplayCurrency,
  t: T,
): string =>
  [
    t("analytics.chartTopA11y", {
      count: String(leading.count),
      amount: spokenMoney(leading.amount, display, t),
    }),
    rest &&
      t("analytics.chartRestA11y", {
        count: String(rest.count),
        amount: spokenMoney(rest.amount, display, t),
      }),
  ]
    .filter(Boolean)
    .join(", ");

export default function AnalyticsScreen({
  data,
  view,
  onChangeView,
  onOpenSubscription,
  add,
}: AnalyticsScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomPadding = useBottomContentPadding(16);
  const { t, locale } = useTranslation();
  const { model, rates, ready, error, retry, devCycleSample } = data;
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const scrollRef = useRef<ScrollViewInstance>(null);
  const animatedScrollRef = useRef<Animated.ScrollView>(null);
  // 지금 탭을 다시 누르면 맨 위로
  useScrollToTop(IS_ANDROID ? scrollRef : animatedScrollRef);

  useEffect(() => {
    if (DEV_SCROLL_TO_END && ready) {
      const id = setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: false });
        animatedScrollRef.current?.scrollToEnd({ animated: false });
      }, 600);
      return () => clearTimeout(id);
    }
  }, [ready]);

  const title = t("analytics.title");
  const hasData = ready && !error && model.count > 0;
  const isEmpty = ready && !error && model.count === 0;

  const display = model.display;
  const monthly = formatMoney(model.monthly, display);

  // 표시 통화와 다른 통화가 합계에 들어가면 쓴 환율 안내 (홈과 같은 문구)
  const fxNote = totalsFxNote(model, rates, t);

  const ranking = view === "subscription" ? model.bySubscription : model.byCategory;
  // 비교할 것이 없으면(구독 하나) 결론 대신 한 달 금액을 말하고, 요약 줄에는 연간만 남김
  const insight = hasData ? insightText(view, ranking, t, locale) : undefined;
  const headline = hasData
    ? (insight ?? t("analytics.headlineTotal", { monthly }))
    : isEmpty
      ? t("analytics.emptyTitle")
      : undefined;
  // 여러 줄로 나눈 제목을 한 문장으로, 금액은 단위까지 읽음
  const headlineA11y = (
    hasData && !insight
      ? t("analytics.headlineTotal", { monthly: spokenMoney(model.monthly, display, t) })
      : (headline ?? "")
  ).replace("\n", " ");
  const summaryOf = (money: (amount: number) => string, key: string) => {
    const amounts = { monthly: money(model.monthly), yearly: money(model.yearly) };
    return t(insight ? key : "home.summaryYearly", amounts);
  };
  const percent = (share: number) => t("analytics.share", { percent: String(share) });

  const chart = hasData
    ? view === "subscription"
      ? buildShareChart(model.bySubscription, model.monthly, display)
      : buildShareChart(model.byCategory, model.monthly, display)
    : null;
  const chartBars = chart?.bars.map(({ key, item, folded, ratio, leading, share }) => ({
    key,
    ratio,
    leading,
    label: percent(share),
    tile: !item ? (
      <FoldedTile label={t("home.blocks.moreShort", { count: String(folded) })} />
    ) : "subscription" in item ? (
      <IconTile size="xs" color={item.subscription.color} icon={item.subscription.icon} />
    ) : (
      <CategoryTile size="xs" category={item.category} />
    ),
  }));
  // 막대는 이 탭을 처음 볼 때 한 번 자람 (보이지 않는 동안 미리 그려져도 기다림)
  const focused = useIsFocused();
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (focused && hasData) setOpened(true);
  }, [focused, hasData]);

  const rows =
    view === "subscription"
      ? model.bySubscription.items.map((item) => {
          const sub = item.subscription;
          return (
            <SubscriptionRow
              key={item.key}
              name={sub.serviceName}
              detail={percent(item.share)}
              amount={formatMoney(item.monthly, display)}
              converted={billedAmount(item, display, t)}
              color={sub.color}
              icon={sub.icon}
              onPress={() => onOpenSubscription(sub.id)}
              accessibilityLabel={t("analytics.rowA11y", {
                name: sub.serviceName,
                amount: spokenMoney(item.monthly, display, t),
                share: String(item.share),
              })}
            />
          );
        })
      : model.byCategory.items.map((item) => {
          const name = categoryLabel(item, t);
          const count = item.members.length;
          return (
            <CategoryRow
              key={item.key}
              category={item.category}
              name={name}
              detail={`${percent(item.share)} · ${countText(count, t)}`}
              amount={formatMoney(item.monthly, display)}
              accessibilityLabel={t("analytics.categoryRowA11y", {
                name,
                count: String(count),
                amount: spokenMoney(item.monthly, display, t),
                share: String(item.share),
              })}
            />
          );
        });

  const content = (
    <>
      <View className="px-5 ios:pt-1 android:pt-3">
        <Text
          className="type-headline text-ink-2"
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          onLongPress={devCycleSample}
        >
          {title}
        </Text>
        {headline ? (
          <Text
            className="type-title text-ink mt-0.5"
            lineBreakStrategyIOS="hangul-word"
            maxFontSizeMultiplier={1.3}
            accessibilityLabel={headlineA11y}
          >
            {headline}
          </Text>
        ) : null}
        {hasData ? (
          <Text
            className="type-callout text-ink-2 mt-2.5"
            maxFontSizeMultiplier={1.5}
            accessibilityLabel={summaryOf(
              (amount) => spokenMoney(amount, display, t),
              "analytics.summaryA11y",
            )}
          >
            {summaryOf((amount) => formatMoney(amount, display), "analytics.summary")}
          </Text>
        ) : null}
        {hasData && fxNote ? (
          <Text className="type-footnote text-ink-3 mt-1" maxFontSizeMultiplier={1.5}>
            {fxNote}
          </Text>
        ) : null}
      </View>

      {error ? (
        <View className="mx-4 mt-3 p-4 rounded-panel bg-surface gap-3">
          <Text className="type-headline text-ink">{t("home.loadError")}</Text>
          <Button variant="outline" label={t("home.retry")} onPress={retry} />
        </View>
      ) : null}

      {isEmpty ? (
        <View className="mt-6">
          <AnalyticsEmptyCard
            subtitle={t("emptyState.noSubscriptions.subtitle")}
            actionLabel={t("emptyState.noSubscriptions.action")}
            onAction={add.openAddMethodSheet}
          />
        </View>
      ) : null}

      {hasData ? (
        <>
          <View className="mt-3 px-4">
            <Segmented
              options={[
                { value: "subscription", label: t("analytics.bySubscription") },
                { value: "category", label: t("analytics.byCategory") },
              ]}
              value={view}
              onChange={onChangeView}
            />
          </View>
          {chart && chartBars ? (
            <ShareChart
              bars={chartBars}
              leadingAmount={formatMoney(chart.leading.amount, display)}
              restAmount={chart.rest ? formatMoney(chart.rest.amount, display) : null}
              opened={opened}
              accessibilityLabel={chartA11y(chart, display, t)}
            />
          ) : null}
          <ListGroup className="mt-4">{rows}</ListGroup>
        </>
      ) : null}
    </>
  );

  const contentContainerStyle = {
    paddingTop: insets.top,
    // 스크롤 끝 여백: 하단 탭 바를 비킴 (Android는 FAB가 없어 + 16)
    paddingBottom: bottomPadding,
  };

  return (
    <View className="flex-1 bg-background">
      {IS_ANDROID ? (
        <>
          <ScrollView
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={contentContainerStyle}
          >
            {content}
          </ScrollView>
          {/* 스크롤된 내용이 상태 표시줄 글자와 겹치지 않도록 바탕색 띠를 덮음 */}
          <View
            className="absolute top-0 left-0 right-0 bg-background"
            style={{ height: insets.top }}
          />
        </>
      ) : (
        <>
          <Animated.ScrollView
            ref={animatedScrollRef}
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="never"
            contentContainerStyle={contentContainerStyle}
            scrollEventThrottle={16}
            onScroll={onScroll}
          >
            {content}
          </Animated.ScrollView>
          {/* 큰 제목이 가려지면 inline 제목, 상태 표시줄 자리는 늘 바탕색 */}
          <InlineTitleBar
            title={title}
            topInset={insets.top}
            scrollY={scrollY}
            collapseAt={TITLE_BOTTOM}
          />
        </>
      )}

      <AddMethodSheet
        visible={add.showAddMethodSheet}
        onClose={add.closeAddMethodSheet}
        onClosed={add.onAddMethodSheetClosed}
        onSelectCamera={add.handleSelectCamera}
        onSelectManual={add.handleSelectManual}
        onSelectPreset={add.handleSelectPreset}
        aiPhotoCount={add.aiPhotoCount}
      />

      <AIPhotoLimitSheet
        visible={add.showLimitModal}
        onClose={add.closeLimitModal}
        onClosed={add.onLimitSheetClosed}
        onWatchAd={add.watchAdAndNavigate}
        onManualInput={add.modalManualInput}
        isAdLoading={add.isAdLoading}
        canWatchAd={add.canWatchAd}
        nextResetDate={add.nextResetDate}
        refillCount={add.aiPhotoMaxCount}
      />
    </View>
  );
}
