// 분석 v2 (DESIGN.md Layout → Tab screens, Components → Analytics Ranking)
// 큰 제목(iOS) / 탑 앱 바(Android) → 요약 줄 "이번 달 ₩81,680 · 연간 ₩980,160" (+ 환율 안내)
// → 구독별 | 카테고리별 세그먼트 → 한 줄 인사이트 → "비싼 순 · n개" 카드(비율 막대, 누적 비율, 70% 울타리)
// 구독이 없으면 빈 카드와 "구독 추가하기"
import { useScrollToTop } from "@react-navigation/native";
import { Fragment, useEffect, useRef } from "react";
import { Platform, ScrollView, type ScrollViewInstance, Text, View } from "react-native";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AddMethodSheet from "../../components/AddMethodSheet";
import AIPhotoLimitSheet from "../../components/AIPhotoLimitSheet";
import AnalyticsEmptyCard from "../../components/AnalyticsEmptyCard";
import Button from "../../components/Button";
import CumulativeFence from "../../components/CumulativeFence";
import InlineTitleBar from "../../components/InlineTitleBar";
import InsightBanner from "../../components/InsightBanner";
import RankRow from "../../components/RankRow";
import Segmented from "../../components/Segmented";
import TabHeader from "../../components/TabHeader";
import type { CategoryRank, Ranking, SubscriptionRank } from "../../domain/analytics";
import { type DisplayCurrency, formatMoney } from "../../domain/money";
import type { AddSubscriptionFlow } from "../../hooks/useAddSubscriptionFlow";
import { useTranslation } from "../../hooks/useTranslation";
import { useBottomContentPadding } from "../../navigations/tabBarInset";
import { andParticle, subjectParticle } from "../../utils/koreanParticle";
import { spokenMoney, totalsFxNote } from "../../utils/subscriptionLabels";
import { templateParts } from "../../utils/templateParts";
import type { AnalyticsData } from "./useAnalyticsData";

const IS_ANDROID = Platform.OS === "android";

// 개발 빌드에서 맨 아래로 스크롤해 보는 확인용 플래그
const DEV_SCROLL_TO_END: boolean = __DEV__ ? require("./devSample").DEV_SCROLL_TO_END : false;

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

/** 금액 아래 줄: 표시 통화와 다르면 "≈ ₩29,000"(월 환산), 연간·주간이면 원래 결제 금액 "연 ₩240,000" */
const subscriptionSubLines = (item: SubscriptionRank, display: DisplayCurrency, t: T): string[] => {
  const lines: string[] = [];
  if (item.currency !== display) {
    lines.push(t("home.list.converted", { amount: formatMoney(item.monthly, display) }));
  }
  if (item.cycle !== "monthly") {
    const amount = formatMoney(item.subscription.price, item.currency);
    lines.push(t(item.cycle === "yearly" ? "analytics.perYear" : "analytics.perWeek", { amount }));
  }
  return lines;
};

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

  // 요약 줄: 이번 달 금액만 강조, 연간은 ink-2. 금액은 표시 통화(설정 → 통화)
  const display = model.display;
  const monthly = formatMoney(model.monthly, display);
  const yearly = formatMoney(model.yearly, display);
  const summaryParts = hasData
    ? templateParts(t("analytics.summary"), { monthly, yearly }).map((part) =>
        part.param === "monthly" ? part : { text: part.text },
      )
    : undefined;
  const summaryA11y = t("analytics.summaryA11y", {
    monthly: spokenMoney(model.monthly, display, t),
    yearly: spokenMoney(model.yearly, display, t),
  });

  // 표시 통화와 다른 통화가 합계에 들어가면 쓴 환율 안내 (홈과 같은 문구)
  const fxNote = totalsFxNote(model, rates, t);

  const ranking = view === "subscription" ? model.bySubscription : model.byCategory;
  const insight = hasData ? insightText(view, ranking, t, locale) : undefined;
  const percentParams = (share: number, cumulative: number) => ({
    shareLabel: t("analytics.share", { percent: String(share) }),
    cumulativeLabel: t("analytics.cumulative", { percent: String(cumulative) }),
  });

  const rows =
    view === "subscription"
      ? model.bySubscription.items.map((item, i) => {
          const sub = item.subscription;
          return (
            <RankRow
              key={item.key}
              name={sub.serviceName}
              amount={formatMoney(item.monthlyPrice, item.currency)}
              subLines={subscriptionSubLines(item, display, t)}
              colors={item.members.map((m) => m.color)}
              segments={item.members.map((m) => ({ color: m.color, weight: 1 }))}
              barRatio={item.barRatio}
              {...percentParams(item.share, item.cumulative)}
              topRule={i > 0 && i - 1 !== ranking.fenceIndex}
              onPress={() => onOpenSubscription(sub.id)}
              accessibilityLabel={t("analytics.rowA11y", {
                name: sub.serviceName,
                amount: spokenMoney(item.monthly, display, t),
                share: String(item.share),
                cumulative: String(item.cumulative),
              })}
            />
          );
        })
      : model.byCategory.items.map((item, i) => {
          const name = categoryLabel(item, t);
          const count = item.members.length;
          return (
            <RankRow
              key={item.key}
              name={name}
              countLabel={countText(count, t)}
              amount={formatMoney(item.monthly, display)}
              colors={item.members.map((m) => m.color)}
              segments={item.members.map((m) => ({ color: m.color, weight: m.monthly }))}
              barRatio={item.barRatio}
              {...percentParams(item.share, item.cumulative)}
              topRule={i > 0 && i - 1 !== ranking.fenceIndex}
              accessibilityLabel={t("analytics.categoryRowA11y", {
                name,
                count: String(count),
                amount: spokenMoney(item.monthly, display, t),
                share: String(item.share),
                cumulative: String(item.cumulative),
              })}
            />
          );
        });

  const fencePercent =
    ranking.fenceIndex != null ? ranking.items[ranking.fenceIndex].cumulative : 0;

  const content = (
    <>
      <TabHeader
        title={title}
        summary={summaryParts}
        summaryA11y={summaryA11y}
        note={fxNote}
        summaryBelowAppBar
        onLongPressTitle={devCycleSample}
      />

      {error ? (
        <View className="mx-4 mt-3 p-4 rounded-panel bg-surface gap-3">
          <Text className="type-headline text-ink">{t("home.loadError")}</Text>
          <Button variant="outline" label={t("home.retry")} onPress={retry} />
        </View>
      ) : null}

      {isEmpty ? (
        <View className="mt-6">
          <AnalyticsEmptyCard
            title={t("analytics.emptyTitle")}
            subtitle={t("emptyState.noSubscriptions.subtitle")}
            actionLabel={t("emptyState.noSubscriptions.action")}
            onAction={add.openAddMethodSheet}
          />
        </View>
      ) : null}

      {hasData ? (
        <>
          <View className="mt-4 px-4 ios:gap-2 android:gap-4">
            <Segmented
              options={[
                { value: "subscription", label: t("analytics.bySubscription") },
                { value: "category", label: t("analytics.byCategory") },
              ]}
              value={view}
              onChange={onChangeView}
            />
            {insight ? <InsightBanner text={insight} /> : null}
          </View>

          <View className="mx-4 mt-3 pt-4 pb-1 gap-1 rounded-panel bg-surface overflow-hidden">
            <View className="px-4 flex-row items-center justify-between gap-3">
              <Text className="type-callout-strong text-ink" accessibilityRole="header">
                {t("analytics.cardTitle")}
              </Text>
              <Text className="type-footnote-medium text-ink-3">
                {countText(ranking.items.length, t)}
              </Text>
            </View>
            {rows.map((row, i) => (
              <Fragment key={row.key}>
                {row}
                {i === ranking.fenceIndex ? (
                  <CumulativeFence
                    label={t("analytics.fence", { percent: String(fencePercent) })}
                    accessibilityLabel={t("analytics.fenceA11y", {
                      percent: String(fencePercent),
                    })}
                  />
                ) : null}
              </Fragment>
            ))}
          </View>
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
          <InlineTitleBar title={title} topInset={insets.top} scrollY={scrollY} />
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
