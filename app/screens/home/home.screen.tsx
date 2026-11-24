// 홈 v2 (DESIGN.md Layout → Home order)
// 상단 줄(iOS 캡션 + 추가 버튼 / Android 탑 앱 바) → 합계 → 결제 노선 카드 → 광고 → "전체 구독 · 금액 순" 목록.
// Android는 추가 행동을 오른쪽 아래 FAB로 둠
import { useEffect, useRef } from "react";
import { Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "../../hooks/useTranslation";
import type { HomeData } from "./useHomeData";
import type { HomeRow } from "../../domain/home";
import { normalizeBillingCycle, resolveWeekday } from "../../domain/billing";
import { formatKrw, formatMoney, formatNumber } from "../../domain/money";
import { templateParts } from "../../utils/templateParts";
import { CATEGORY_VALUES } from "../../utils/subscriptionOptions";
import TopRow from "../../components/v2/TopRow";
import TopAppBar from "../../components/v2/TopAppBar";
import Fab from "../../components/v2/Fab";
import TotalBlock from "../../components/v2/TotalBlock";
import RouteMap from "../../components/v2/RouteMap";
import AdSlot from "../../components/v2/AdSlot";
import SectionHeader from "../../components/v2/SectionHeader";
import ListGroup from "../../components/v2/ListGroup";
import SubscriptionRow from "../../components/v2/SubscriptionRow";
import Button from "../../components/v2/Button";
import AddMethodBottomSheet from "../../components/home/AddMethodBottomSheet";
import AIPhotoLimitModal from "../../components/AIPhotoLimitModal";

const IS_ANDROID = Platform.OS === "android";

// 스크롤 끝 여백 (DESIGN.md Platform frames). 두 플랫폼 모두 화면이 하단 탭 바 아래까지 그려짐
// - iOS: 떠 있는 탭 바·홈 인디케이터를 비켜 120
// - Android: M3 내비게이션 바(80) + 제스처 영역 위로 FAB(56)와 위아래 16을 비킴 (제스처 24면 192)
const IOS_BOTTOM_PADDING = 120;
const ANDROID_NAV_BAR = 80;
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
  changeShowAddMethodSheet: () => void;

  // AI 사진 촬영 관련
  aiPhotoCount: number;
  aiPhotoMaxCount: number;
  showLimitModal: boolean;
  onCloseLimitModal: () => void;
  onWatchAd: () => void;
  onModalManualInput: () => void;
  isAdLoading: boolean;
  canWatchAd: boolean;
  dailyAdCount: number;
  maxDailyAdCount: number;
}

type T = (key: string, params?: Record<string, string>) => string;

/** "매월 21일 · 생산성" */
const rowDetail = (row: HomeRow, t: T): string => {
  const sub = row.subscription;
  const cycle = normalizeBillingCycle(sub.billingCycle);
  let when = t(`addSubscription.cycles.${cycle}`);
  if (cycle === "weekly") {
    const weekday = resolveWeekday(sub);
    if (weekday != null) {
      when = t("home.list.weekly", { weekday: t("home.list.weekdays").split(",")[weekday] });
    }
  } else if (sub.paymentDate) {
    const created = new Date(sub.createdAt);
    when =
      cycle === "yearly" && !Number.isNaN(created.getTime())
        ? t("home.list.yearly", {
            month: String(created.getMonth() + 1),
            day: String(sub.paymentDate),
          })
        : t("home.list.monthly", { day: String(sub.paymentDate) });
  }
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
  changeShowAddMethodSheet,
  aiPhotoCount,
  aiPhotoMaxCount,
  showLimitModal,
  onCloseLimitModal,
  onWatchAd,
  onModalManualInput,
  isAdLoading,
  canWatchAd,
  dailyAdCount,
  maxDailyAdCount,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { model, today, rates, ready, error, retry, devCycleSample } = data;
  const scrollRef = useRef<ScrollView>(null);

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

  // 요약 줄: 연간 · (오늘 결제 | 다음 결제까지 n일)
  const yearly = formatKrw(model.yearlyKrw);
  const summary =
    model.count === 0 || model.nextDays == null
      ? templateParts(t("home.summaryYearly"), { yearly })
      : model.nextDays === 0
        ? templateParts(t("home.summaryToday"), { yearly, today: formatKrw(model.todayKrw) })
        : templateParts(t("home.summaryNext"), {
            yearly,
            days: t("home.daysValue", { days: String(model.nextDays) }),
          });

  // 외화가 합계에 들어가면 환율 안내
  const fxParts: string[] = [];
  if (model.foreignCurrencies.some((c) => c !== "JPY")) {
    fxParts.push(t("home.fxUsd", { rate: formatNumber(rates.USD_KRW) }));
  }
  if (model.foreignCurrencies.includes("JPY")) {
    fxParts.push(t("home.fxJpy", { rate: formatNumber(rates.USD_KRW / rates.USD_JPY, 2) }));
  }
  const fxNote = fxParts.length ? t("home.fxNote", { rates: fxParts.join(" · ") }) : undefined;

  const addLabel = t("home.add");

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingBottom: IS_ANDROID
            ? insets.bottom + ANDROID_NAV_BAR + FAB_CLEARANCE
            : IOS_BOTTOM_PADDING,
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
            figure={formatNumber(model.monthlyKrw)}
            summary={summary}
            fxNote={fxNote}
            accessibilityLabel={t("home.totalA11y", {
              month,
              amount: formatNumber(model.monthlyKrw),
              count: String(model.count),
            })}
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
                const converted =
                  row.convertedKrw != null
                    ? t("home.list.converted", { amount: formatKrw(row.convertedKrw) })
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
        <View className="absolute right-4" style={{ bottom: insets.bottom + ANDROID_NAV_BAR + 16 }}>
          <Fab onPress={handleFabPress} accessibilityLabel={addLabel} />
        </View>
      ) : null}

      <AddMethodBottomSheet
        visible={showAddMethodSheet}
        onClose={changeShowAddMethodSheet}
        onSelectCamera={handleSelectCamera}
        onSelectManual={handleSelectManual}
        aiPhotoCount={aiPhotoCount}
        aiPhotoMaxCount={aiPhotoMaxCount}
      />

      <AIPhotoLimitModal
        visible={showLimitModal}
        onClose={onCloseLimitModal}
        onWatchAd={onWatchAd}
        onManualInput={onModalManualInput}
        isAdLoading={isAdLoading}
        canWatchAd={canWatchAd}
        dailyAdCount={dailyAdCount}
        maxDailyAdCount={maxDailyAdCount}
      />
    </View>
  );
}
