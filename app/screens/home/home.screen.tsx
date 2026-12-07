// 홈 v2 (DESIGN.md Layout → Home order)
// 상단 줄(iOS 캡션 + 추가 버튼 / Android 탑 앱 바) → 합계 → 결제 노선 카드 → 광고 → "전체 구독 · 금액 순" 목록.
// Android는 추가 행동을 오른쪽 아래 FAB로 둠
import { useEffect, useRef } from "react";
import { Platform, ScrollView, type ScrollViewInstance, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AddMethodSheet from "../../components/AddMethodSheet";
import AdSlot from "../../components/AdSlot";
import AIPhotoLimitSheet from "../../components/AIPhotoLimitSheet";
import Button from "../../components/Button";
import Fab from "../../components/Fab";
import ListGroup from "../../components/ListGroup";
import { SNACKBAR_LIFT } from "../../components/NoticeHost";
import RouteMap from "../../components/RouteMap";
import SectionHeader from "../../components/SectionHeader";
import SubscriptionRow from "../../components/SubscriptionRow";
import TopAppBar from "../../components/TopAppBar";
import TopRow from "../../components/TopRow";
import TotalBlock from "../../components/TotalBlock";
import type { HomeRow } from "../../domain/home";
import { currencySymbol, formatFigure, formatMoney } from "../../domain/money";
import { useTranslation } from "../../hooks/useTranslation";
import { ANDROID_NAV_BAR, useBottomContentPadding } from "../../navigations/tabBarInset";
import { useNoticeStore } from "../../stores/useNoticeStore";
import { billingWhenLabel } from "../../utils/billingLabel";
import { spokenMoney, totalsFxNote } from "../../utils/subscriptionLabels";
import { CATEGORY_VALUES } from "../../utils/subscriptionOptions";
import { templateParts } from "../../utils/templateParts";
import type { HomeData } from "./useHomeData";

const IS_ANDROID = Platform.OS === "android";

// 스크롤 끝 여백 (navigations/tabBarInset.tsx): 하단 탭 바를 비킴
// Android는 내비게이션 바 위로 FAB(56)와 위아래 16을 더 비킴 (제스처 24면 192)
const FAB_CLEARANCE = 16 + 56 + 16;

// 개발 빌드에서 맨 아래로 스크롤해 보는 확인용 플래그
const DEV_SCROLL_TO_END: boolean = __DEV__ ? require("./devSample").DEV_SCROLL_TO_END : false;

interface HomeScreenProps {
  data: HomeData;
  onOpenSubscription: (subscriptionId: string) => void;
  onOpenUpcoming: () => void;

  showAddMethodSheet: boolean;
  handleFabPress: () => void;
  handleSelectCamera: () => void;
  handleSelectManual: () => void;
  handleSelectPreset: () => void;
  changeShowAddMethodSheet: () => void;
  onAddMethodSheetClosed: () => void;

  // AI 사진 촬영 관련
  aiPhotoCount: number;
  showLimitModal: boolean;
  onCloseLimitModal: () => void;
  onWatchAd: () => void;
  onModalManualInput: () => void;
  onLimitSheetClosed: () => void;
  isAdLoading: boolean;
  canWatchAd: boolean;
  nextResetDate: Date | null;
  aiPhotoMaxCount: number;
}

type T = (key: string, params?: Record<string, string>) => string;

/** "매월 21일 · 생산성" */
const rowDetail = (row: HomeRow, t: T): string => {
  const sub = row.subscription;
  const when = billingWhenLabel(sub, t);
  const category = sub.category?.trim();
  if (!category) return when;
  const known = (CATEGORY_VALUES as readonly string[]).includes(category.toLowerCase());
  return `${when} · ${known ? t(`addSubscription.categories.${category.toLowerCase()}`) : category}`;
};

export default function HomeScreen({
  data,
  onOpenSubscription,
  onOpenUpcoming,
  showAddMethodSheet,
  handleFabPress,
  handleSelectCamera,
  handleSelectManual,
  handleSelectPreset,
  changeShowAddMethodSheet,
  onAddMethodSheetClosed,
  aiPhotoCount,
  showLimitModal,
  onCloseLimitModal,
  onWatchAd,
  onModalManualInput,
  onLimitSheetClosed,
  isAdLoading,
  canWatchAd,
  nextResetDate,
  aiPhotoMaxCount,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomPadding = useBottomContentPadding(FAB_CLEARANCE);
  const { t } = useTranslation();
  const { model, today, rates, ready, error, retry, devCycleSample } = data;
  const scrollRef = useRef<ScrollViewInstance>(null);

  const reduceMotion = useReducedMotion();

  // 구독을 추가하고 돌아오면 노선도(새 정류장)가 보이도록 맨 위로 (분석 탭에서 추가해 스크롤된 홈으로 올 수 있음)
  useEffect(() => {
    if (data.newSubscriptionId) scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
  }, [data.newSubscriptionId, reduceMotion]);

  // Android: Snackbar가 떠 있는 동안 FAB를 그 위로 올림 (M3)
  const snackbarShown = useNoticeStore((s) => s.current != null);
  const fabStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: withTiming(snackbarShown ? -SNACKBAR_LIFT : 0, {
          duration: reduceMotion ? 0 : 240,
        }),
      },
    ],
  }));

  useEffect(() => {
    if (DEV_SCROLL_TO_END && ready) {
      const id = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 600);
      return () => clearTimeout(id);
    }
  }, [ready]);

  const month = t("home.monthNames").split(",")[today.getMonth()] ?? String(today.getMonth() + 1);
  // 첫 불러오기 전에는 "0개"·"₩0"이 잠깐 보이지 않도록 제목과 합계를 비워 둠
  const title = ready ? t("home.title", { month, count: String(model.count) }) : "";
  const isEmpty = ready && !error && model.count === 0;

  // 요약 줄: 연간 · (오늘 결제 | 다음 결제까지 n일). 금액은 표시 통화(설정 → 통화)
  const display = model.display;
  const yearly = formatMoney(model.yearly, display);
  const summary =
    model.count === 0 || model.nextDays == null
      ? templateParts(t("home.summaryYearly"), { yearly })
      : model.nextDays === 0
        ? templateParts(t("home.summaryToday"), {
            yearly,
            today: formatMoney(model.todayTotal, display),
          })
        : templateParts(t("home.summaryNext"), {
            yearly,
            days: t("home.daysValue", { days: String(model.nextDays) }),
          });

  // 표시 통화와 다른 통화가 합계에 들어가면 쓴 환율 안내 ("환율 $1 = ₩1,450 기준")
  const fxNote = totalsFxNote(model, rates, t);

  const addLabel = t("home.add");

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingBottom: bottomPadding,
        }}
      >
        {IS_ANDROID ? (
          <TopAppBar title={title} onLongPressTitle={devCycleSample} />
        ) : (
          <TopRow
            title={title}
            onAdd={handleFabPress}
            addLabel={addLabel}
            onLongPressTitle={devCycleSample}
          />
        )}

        {ready ? (
          <TotalBlock
            // 연간·주간 구독이 합계에 있으면 합계가 이번 달 실제 청구액이 아니라 월 환산임을 밝힘.
            // 매월만 있으면 라벨 없음 (iOS 상단 줄·Android 탑 앱 바 모두 같은 합계 블록)
            label={model.monthlyEquivalent ? t("home.monthlyEquivalent") : undefined}
            figure={formatFigure(model.monthly, display)}
            currencyMark={currencySymbol(display) ?? undefined}
            summary={summary}
            fxNote={fxNote}
            accessibilityLabel={
              model.monthlyEquivalent
                ? t("home.totalA11yEquivalent", {
                    amount: spokenMoney(model.monthly, display, t),
                    count: String(model.count),
                  })
                : t("home.totalA11y", {
                    month,
                    amount: spokenMoney(model.monthly, display, t),
                    count: String(model.count),
                  })
            }
          />
        ) : null}

        {error ? (
          <View className="mx-4 p-4 rounded-panel bg-surface gap-3">
            <Text className="type-headline text-ink">{t("home.loadError")}</Text>
            <Button variant="outline" label={t("home.retry")} onPress={retry} />
          </View>
        ) : ready ? (
          <RouteMap
            payments={model.payments}
            display={display}
            today={today}
            empty={isEmpty}
            onCapture={handleSelectCamera}
            onManual={handleSelectManual}
            onPressMore={onOpenUpcoming}
          />
        ) : null}

        <AdSlot className="mt-4" />

        {model.rows.length > 0 ? (
          <View className="mt-6">
            <SectionHeader title={t("home.list.title")} note={t("home.list.order")} />
            <ListGroup>
              {model.rows.map((row) => {
                const sub = row.subscription;
                const amount = formatMoney(sub.price, sub.currency || "KRW");
                // 원래 통화가 표시 통화와 다를 때만 "≈ 표시 통화" 줄 (같거나 환율이 없으면 null)
                const converted =
                  row.converted != null
                    ? t("home.list.converted", { amount: formatMoney(row.converted, display) })
                    : undefined;
                const detail = rowDetail(row, t);
                const changedLabel = row.changed ? t("home.route.changed") : undefined;
                return (
                  <SubscriptionRow
                    key={sub.id}
                    name={sub.serviceName}
                    detail={detail}
                    amount={amount}
                    converted={converted}
                    color={sub.color}
                    icon={sub.icon}
                    changedLabel={changedLabel}
                    onPress={() => onOpenSubscription(sub.id)}
                    accessibilityLabel={[
                      t("home.list.a11yRow", { name: sub.serviceName, detail, amount }),
                      converted,
                      changedLabel,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  />
                );
              })}
            </ListGroup>
          </View>
        ) : null}
      </ScrollView>

      {/* 스크롤된 내용이 상태 표시줄 글자와 겹치지 않도록 바탕색 띠를 덮음 */}
      <View
        className="absolute top-0 left-0 right-0 bg-background"
        style={{ height: insets.top }}
      />

      {IS_ANDROID ? (
        <Animated.View
          className="absolute right-4"
          style={[{ bottom: insets.bottom + ANDROID_NAV_BAR + 16 }, fabStyle]}
        >
          <Fab onPress={handleFabPress} accessibilityLabel={addLabel} />
        </Animated.View>
      ) : null}

      <AddMethodSheet
        visible={showAddMethodSheet}
        onClose={changeShowAddMethodSheet}
        onClosed={onAddMethodSheetClosed}
        onSelectCamera={handleSelectCamera}
        onSelectManual={handleSelectManual}
        onSelectPreset={handleSelectPreset}
        aiPhotoCount={aiPhotoCount}
      />

      <AIPhotoLimitSheet
        visible={showLimitModal}
        onClose={onCloseLimitModal}
        onClosed={onLimitSheetClosed}
        onWatchAd={onWatchAd}
        onManualInput={onModalManualInput}
        isAdLoading={isAdLoading}
        canWatchAd={canWatchAd}
        nextResetDate={nextResetDate}
        refillCount={aiPhotoMaxCount}
      />
    </View>
  );
}
