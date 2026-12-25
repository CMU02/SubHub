// 홈의 아이콘 판 (DESIGN.md "Icon Grid", 시그니처)
// 구독을 결제일 순으로 같은 크기의 칸에 놓음. 누른 칸의 줄 아래에 카드가 펼쳐지고, 카드를 누르면 상세로 감
// - 한 페이지에 다 안 들어가면 옆으로 넘김. 넘기면 펼친 카드는 접음
// - 한 번에 하나만 펼침. 같은 칸을 다시 누르면 접음. 방금 추가한 구독은 펼쳐서 보여 줌
// - 칸 수와 높이 계산은 domain/homeGrid.ts
import * as Haptics from "expo-haptics";
import { Info, Pencil, Trash2 } from "lucide-react-native";
import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  Platform,
  ScrollView,
  type ScrollViewInstance,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { type SharedValue, useAnimatedScrollHandler } from "react-native-reanimated";
import type { HomeRow } from "../domain/home";
import {
  fitPage,
  GRID,
  gridColumns,
  gridRows,
  openPanelBottom,
  type Rect,
} from "../domain/homeGrid";
import type { DisplayCurrency } from "../domain/money";
import { useReduceMotion } from "../hooks/useReduceMotion";
import { useTranslation } from "../hooks/useTranslation";
import type { Subscription } from "../types/Subscription";
import GridCell, { type GridA11yActions, TileFace } from "./GridCell";
import GridPanel, { Card } from "./GridPanel";
import TileMenu, { type MenuAction, type MenuContent } from "./TileMenu";

interface HomeGridProps {
  /** 결제일 순 */
  rows: HomeRow[];
  display: DisplayCurrency;
  /** 방금 추가한 구독 id. 그 구독을 펼침 */
  newSubscriptionId: string | null;
  onOpenSubscription: (subscriptionId: string) => void;
  onEditSubscription: (subscriptionId: string) => void;
  onDeleteSubscription: (subscription: Subscription) => void;
  /** 카드를 펼쳤을 때, 그 카드의 아래 끝 (판 위에서부터) */
  onReveal: (bottom: number) => void;
  /** 판 위에서 페이지 점 위까지. 접힌 판이 이만큼을 채우게 페이지를 나눔 */
  space: number;
  /** 판 위에서 오른쪽 아래 + 버튼 위까지 (Android) */
  cornerSpace: number;
  /** 옆으로 넘긴 거리. 화면 아래에 고정된 페이지 점(PageDots)이 따라감 */
  scrollX: SharedValue<number>;
  /** 페이지 수나 지금 페이지가 바뀔 때 */
  onPages: (pages: { count: number; page: number }) => void;
  /** 카드를 펼치거나 접을 때 */
  onOpenChange: (open: boolean) => void;
  ref?: Ref<HomeGridHandle>;
}

export interface HomeGridHandle {
  /** 한 페이지 앞뒤로 넘김 (페이지 점의 스크린 리더 동작) */
  step: (by: 1 | -1) => void;
}

/** D-n 표시가 타일 위로 나오는 만큼. 옆으로 넘기는 영역이 밖을 잘라 안쪽에 비워 둠 */
const BADGE_OVERHANG = 8;

const AnimatedPager = Animated.createAnimatedComponent(ScrollView);

export default function HomeGrid({
  rows,
  display,
  newSubscriptionId,
  onOpenSubscription,
  onEditSubscription,
  onDeleteSubscription,
  onReveal,
  space,
  cornerSpace,
  scrollX,
  onPages,
  onOpenChange,
  ref,
}: HomeGridProps) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation();
  const columns = gridColumns(width);
  const ids = rows.map((r) => r.subscription.id);

  /** 누른 구독. 없으면 모두 접음 */
  const [chosen, setChosen] = useState<string | null>(null);
  const [seenNewId, setSeenNewId] = useState<string | null>(null);
  // 저장 직후에는 id가 목록보다 먼저 올 수 있으므로, 그 구독이 목록에 생겼을 때 한 번만 펼침
  if (newSubscriptionId == null) {
    if (seenNewId != null) setSeenNewId(null);
  } else if (newSubscriptionId !== seenNewId && ids.includes(newSubscriptionId)) {
    setSeenNewId(newSubscriptionId);
    setChosen(newSubscriptionId);
  }
  // 펼친 구독을 지웠으면 접힌 상태로
  const openId = chosen !== null && ids.includes(chosen) ? chosen : null;

  // 이름과 요금의 높이는 글자 크기 설정에 따라 달라지므로 첫 칸을 재어 씀
  const [labelHeight, setLabelHeight] = useState(0);
  const { gap, size, tile } = fitPage({ space, cornerSpace, labelHeight, columns });
  const cellHeight = labelHeight > 0 ? tile + labelHeight : 0;
  const pages = gridRows(rows, size).map((page) => gridRows(page, columns));

  const pagerRef = useRef<ScrollViewInstance>(null);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollX.set(e.contentOffset.x);
  });
  const [turned, setTurned] = useState(0);
  // 구독을 지워 페이지가 줄면 마지막 페이지로
  const page = Math.min(turned, Math.max(pages.length - 1, 0));
  const settle = (offset: number) => {
    const next = Math.round(offset / width);
    if (next === page) return;
    setTurned(next);
    // 보이지 않는 페이지에 펼친 카드가 남아 판 높이만 차지하지 않게
    setChosen(null);
  };

  const count = pages.length;
  useEffect(() => onPages({ count, page }), [count, page, onPages]);
  // 페이지가 줄어 지금 자리가 없어졌으면 스크롤도 마지막 페이지로 옮김 (OS가 늘 당겨 주지는 않음)
  useEffect(() => {
    if (count === 0 || turned < count) return;
    setTurned(count - 1);
    pagerRef.current?.scrollTo({ x: (count - 1) * width, animated: false });
  }, [count, turned, width]);
  const isOpen = openId != null;
  useEffect(() => onOpenChange(isOpen), [isOpen, onOpenChange]);
  useImperativeHandle(ref, () => ({
    step: (by) => {
      const next = Math.min(Math.max(page + by, 0), count - 1);
      pagerRef.current?.scrollTo({ x: next * width, animated: !reduceMotion });
      settle(next * width);
    },
  }));

  const toggle = (id: string, line: number) => {
    const next = id === openId ? null : id;
    setChosen(next);
    if (next && cellHeight > 0) onReveal(openPanelBottom({ row: line, cellHeight, gap }));
  };

  // 방금 추가한 구독이 있는 페이지로 넘기고, 아래쪽 줄이면 그 카드가 보이는 데까지 스크롤
  const isNewLine = (line: HomeRow[]) => line.some((r) => r.subscription.id === newSubscriptionId);
  const newPage = pages.findIndex((p) => p.some(isNewLine));
  const newLine = newPage < 0 ? -1 : pages[newPage].findIndex(isNewLine);
  const newBottom =
    newLine < 0 || cellHeight === 0 ? 0 : openPanelBottom({ row: newLine, cellHeight, gap });
  useEffect(() => {
    if (newBottom === 0) return;
    setTurned(newPage);
    pagerRef.current?.scrollTo({ x: newPage * width, animated: !reduceMotion });
    onReveal(newBottom);
  }, [newBottom, newPage, width, reduceMotion, onReveal]);

  // 꾹 누르면 뜨는 메뉴
  const [menu, setMenu] = useState<MenuContent | null>(null);
  const actionsOf = (row: HomeRow): MenuAction[] => {
    const sub = row.subscription;
    return [
      {
        key: "detail",
        label: t("home.blocks.menuDetail"),
        Icon: Info,
        onPress: () => onOpenSubscription(sub.id),
      },
      {
        key: "edit",
        label: t("detail.edit"),
        Icon: Pencil,
        onPress: () => onEditSubscription(sub.id),
      },
      {
        key: "delete",
        label: t("detail.delete"),
        Icon: Trash2,
        destructive: true,
        onPress: () => onDeleteSubscription(sub),
      },
    ];
  };
  const openMenu = (row: HomeRow, rect: Rect, lifted: ReactNode) => {
    if (Platform.OS === "ios") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press);
    setMenu({ rect, title: row.subscription.serviceName, lifted, actions: actionsOf(row) });
  };
  const openCardMenu = (row: HomeRow, rect: Rect) =>
    openMenu(
      row,
      rect,
      <Card row={row} isNew={row.subscription.id === newSubscriptionId} display={display} />,
    );
  // 스크린 리더는 꾹 누르지 않고 행동 목록에서 바로 고름
  const a11yActions = (row: HomeRow): GridA11yActions => {
    const actions = actionsOf(row);
    return {
      actions: actions.map(({ key, label }) => ({ name: key, label })),
      run: (name) => actions.find((a) => a.key === name)?.onPress(),
    };
  };

  return (
    <View style={{ marginTop: -BADGE_OVERHANG }}>
      <AnimatedPager
        ref={pagerRef}
        horizontal
        pagingEnabled
        scrollEnabled={pages.length > 1}
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        scrollEventThrottle={16}
        onScroll={onScroll}
        onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.x)}
      >
        {pages.map((lines, p) => (
          <View
            key={lines[0][0].subscription.id}
            style={{ width, paddingHorizontal: GRID.inset, paddingTop: BADGE_OVERHANG }}
            // 다른 페이지의 칸이 스크린 리더에 먼저 잡히지 않게
            importantForAccessibility={p === page ? "auto" : "no-hide-descendants"}
            accessibilityElementsHidden={p !== page}
          >
            {lines.map((line, r) => {
              const at = line.findIndex((row) => row.subscription.id === openId);
              return (
                <View key={line[0].subscription.id} style={{ marginTop: r === 0 ? 0 : gap }}>
                  <View className="flex-row" style={{ gap: GRID.gap }}>
                    {line.map((row, c) => (
                      <GridCell
                        key={row.subscription.id}
                        row={row}
                        // 왼쪽 위부터 비스듬히 차례로 나타남
                        order={r + c}
                        open={row.subscription.id === openId}
                        tile={tile}
                        onLabelHeight={p === 0 && r === 0 && c === 0 ? setLabelHeight : undefined}
                        onPress={() => toggle(row.subscription.id, r)}
                        onMenu={(rect) => openMenu(row, rect, <TileFace row={row} size={tile} />)}
                        a11yActions={a11yActions(row)}
                      />
                    ))}
                    {/* 마지막 줄의 남은 칸: 다른 줄과 칸 폭을 맞춤 */}
                    {Array.from({ length: columns - line.length }, (_, i) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: 상태 없는 빈 자리라 순서가 바뀔 일이 없음
                      <View key={`empty-${i}`} className="flex-1" />
                    ))}
                  </View>
                  <GridPanel
                    row={at < 0 ? null : line[at]}
                    origin={(Math.max(at, 0) + 0.5) / columns}
                    isNew={at >= 0 && line[at].subscription.id === newSubscriptionId}
                    display={display}
                    onOpenSubscription={onOpenSubscription}
                    onMenu={openCardMenu}
                    a11yActions={a11yActions}
                  />
                </View>
              );
            })}
          </View>
        ))}
      </AnimatedPager>
      <TileMenu content={menu} onClose={() => setMenu(null)} />
    </View>
  );
}
