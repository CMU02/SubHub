// 홈 (DESIGN.md Layout → Home order)
// 상단 줄(iOS 캡션 / Android 탑 앱 바) → 합계 → 광고 → 아이콘 판(결제일 순, 누르면 그 자리에서 펼침).
// 구독이 없을 때만 광고가 첫 구독 추가 카드 아래에 옴.
// 추가 행동: iOS는 하단 탭 옆 버튼(components/GlassTabBar.tsx), Android는 오른쪽 아래 FAB 메뉴
import { useScrollToTop } from "@react-navigation/native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Platform,
  ScrollView,
  type ScrollViewInstance,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AddFlowOverlays, { FAB_CLEARANCE } from "../../components/AddFlowOverlays";
import AdSlot from "../../components/AdSlot";
import Button from "../../components/Button";
import ConfirmDialog from "../../components/ConfirmDialog";
import HomeEmptyCard from "../../components/HomeEmptyCard";
import HomeGrid, { type HomeGridHandle } from "../../components/HomeGrid";
import PageDots, { usePageDotsTop } from "../../components/PageDots";
import TopAppBar from "../../components/TopAppBar";
import TopRow from "../../components/TopRow";
import TotalBlock from "../../components/TotalBlock";
import { currencySymbol, formatFigure, formatMoney } from "../../domain/money";
import type { AddSubscriptionFlow } from "../../hooks/useAddSubscriptionFlow";
import type { useConfirmDelete } from "../../hooks/useConfirmDelete";
import { useReduceMotion } from "../../hooks/useReduceMotion";
import { useTranslation } from "../../hooks/useTranslation";
import { useBottomContentPadding } from "../../navigations/tabBarInset";
import type { Subscription } from "../../types/Subscription";
import { countKey } from "../../utils/countKey";
import { spokenMoney, totalsFxNote } from "../../utils/subscriptionLabels";
import { templateParts } from "../../utils/templateParts";
import type { HomeData } from "./useHomeData";

const IS_ANDROID = Platform.OS === "android";

// 개발 빌드에서 맨 아래로 스크롤해 보는 확인용 플래그
const DEV_SCROLL_TO_END: boolean = __DEV__ ? require("./devSample").DEV_SCROLL_TO_END : false;

interface HomeScreenProps {
  data: HomeData;
  onOpenSubscription: (subscriptionId: string) => void;
  onEditSubscription: (subscriptionId: string) => void;
  /** 삭제 확인을 띄움 */
  onDeleteSubscription: (subscription: Subscription) => void;
  deleteDialog: ReturnType<typeof useConfirmDelete>["dialog"];
  /** 구독 추가 흐름 (빈 화면 버튼, Android FAB 메뉴) */
  add: AddSubscriptionFlow;
}

/** 카드가 거의 다 펼쳐진 뒤에 스크롤함. 먼저 하면 아직 짧은 내용 끝에서 멈춤 */
const REVEAL_DELAY = 240;
/** FAB_CLEARANCE에 든 버튼 위 여백 가운데 칸이 들어와도 되는 만큼 */
const FAB_GAP = 12;

export default function HomeScreen({
  data,
  onOpenSubscription,
  onEditSubscription,
  onDeleteSubscription,
  deleteDialog,
  add,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomPadding = useBottomContentPadding(FAB_CLEARANCE);
  const { t } = useTranslation();
  const { model, today, rates, ready, error, retry, devCycleSample } = data;
  const scrollRef = useRef<ScrollViewInstance>(null);

  const reduceMotion = useReduceMotion();
  // 홈 탭을 다시 누르면 맨 위로
  useScrollToTop(scrollRef);

  // 구독을 추가하고 돌아오면 방금 추가한 구독이 보이도록 맨 위로 (분석 탭에서 추가해 스크롤된 홈으로 올 수 있음)
  useEffect(() => {
    if (data.newSubscriptionId) scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
  }, [data.newSubscriptionId, reduceMotion]);

  // 펼친 카드가 탭 바에 가리면 보이는 데까지 스크롤
  const [viewport, setViewport] = useState(0);
  const [gridTop, setGridTop] = useState(0);
  const scrollY = useRef(0);
  // 페이지 점은 스크롤과 상관없이 탭 바 위에 고정
  const { width } = useWindowDimensions();
  const dotsTop = usePageDotsTop();
  const pagerX = useSharedValue(0);
  const [pager, setPager] = useState({ count: 1, page: 0 });
  const gridRef = useRef<HomeGridHandle>(null);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [cardOpen, setCardOpen] = useState(false);
  const visible = viewport - bottomPadding;
  const reveal = useCallback(
    (bottom: number) => {
      clearTimeout(revealTimer.current);
      revealTimer.current = setTimeout(
        () => {
          const y = gridTop + bottom - visible;
          if (visible > 0 && y > scrollY.current) {
            scrollRef.current?.scrollTo({ y, animated: !reduceMotion });
          }
        },
        reduceMotion ? 50 : REVEAL_DELAY,
      );
    },
    [gridTop, visible, reduceMotion],
  );
  useEffect(() => () => clearTimeout(revealTimer.current), []);

  useEffect(() => {
    if (DEV_SCROLL_TO_END && ready) {
      const id = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 600);
      return () => clearTimeout(id);
    }
  }, [ready]);

  const month = t("home.monthNames").split(",")[today.getMonth()] ?? String(today.getMonth() + 1);
  // 첫 불러오기 전에는 "0개"·"₩0"이 잠깐 보이지 않도록 제목과 합계를 비워 둠
  const title = ready
    ? t(countKey("home.title", model.count), { month, count: String(model.count) })
    : "";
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

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        ref={scrollRef}
        onLayout={(e) => setViewport(e.nativeEvent.layout.height)}
        onScroll={(e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={32}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        // Android FAB 메뉴가 열려 있는 동안 TalkBack이 뒤 화면으로 빠져나가지 않게
        importantForAccessibility={
          IS_ANDROID && add.showAddMethodSheet ? "no-hide-descendants" : "auto"
        }
        contentContainerStyle={{
          paddingTop: insets.top,
          // 모두 접혀 있으면 판이 화면을 꽉 채우고 스크롤되지 않음. 펼치면 + 버튼까지 비켜 스크롤함
          paddingBottom: cardOpen || model.rows.length === 0 ? bottomPadding : dotsTop,
        }}
      >
        {IS_ANDROID ? (
          <TopAppBar title={title} onLongPressTitle={devCycleSample} />
        ) : (
          <TopRow title={title} onLongPressTitle={devCycleSample} />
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
                ? t(countKey("home.totalA11yEquivalent", model.count), {
                    amount: spokenMoney(model.monthly, display, t),
                    count: String(model.count),
                  })
                : t(countKey("home.totalA11y", model.count), {
                    month,
                    amount: spokenMoney(model.monthly, display, t),
                    count: String(model.count),
                  })
            }
          />
        ) : null}

        {ready && !error && !isEmpty ? <AdSlot className="mb-6" /> : null}

        {error ? (
          <View className="mx-4 p-4 rounded-panel bg-surface gap-3">
            <Text className="type-headline text-ink">{t("home.loadError")}</Text>
            <Button variant="outline" label={t("home.retry")} onPress={retry} />
          </View>
        ) : isEmpty ? (
          <>
            <HomeEmptyCard onCapture={add.handleSelectCamera} onManual={add.handleSelectManual} />
            <AdSlot className="mt-6" />
          </>
        ) : ready ? (
          <View onLayout={(e) => setGridTop(e.nativeEvent.layout.y)}>
            <HomeGrid
              rows={model.rows}
              display={display}
              newSubscriptionId={data.newSubscriptionId}
              onOpenSubscription={onOpenSubscription}
              onEditSubscription={onEditSubscription}
              onDeleteSubscription={onDeleteSubscription}
              onReveal={reveal}
              space={viewport - dotsTop - gridTop}
              cornerSpace={
                IS_ANDROID ? viewport - bottomPadding + FAB_GAP - gridTop : Number.POSITIVE_INFINITY
              }
              onOpenChange={setCardOpen}
              scrollX={pagerX}
              onPages={setPager}
              ref={gridRef}
            />
          </View>
        ) : null}
      </ScrollView>

      {/* 스크롤된 내용이 상태 표시줄 글자와 겹치지 않도록 바탕색 띠를 덮음 */}
      <View
        className="absolute top-0 left-0 right-0 bg-background"
        style={{ height: insets.top }}
      />

      {ready && !error && !isEmpty ? (
        <PageDots
          count={pager.count}
          page={pager.page}
          x={pagerX}
          pageWidth={width}
          onStep={(by) => gridRef.current?.step(by)}
        />
      ) : null}

      <AddFlowOverlays add={add} />

      {IS_ANDROID ? (
        <ConfirmDialog
          isOpen={deleteDialog.open}
          onOpenChange={deleteDialog.onOpenChange}
          title={t("detail.deleteTitle", { name: deleteDialog.name })}
          message={t("detail.deleteMessage")}
          cancelLabel={t("detail.cancel")}
          confirmLabel={t("detail.deleteConfirm")}
          destructive
          onConfirm={deleteDialog.onConfirm}
        />
      ) : null}
    </View>
  );
}
