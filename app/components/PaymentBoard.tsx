// 홈의 한 판 (DESIGN.md "Payment Board", 시그니처)
// 앞으로 30일의 결제를 결제일 순으로 놓고 금액만큼 넓이를 나눔. 고른 결제까지 빠져나갈 금액을 아래에 보여 줌
// - 늘 하나가 골라져 있음. 처음에는 가장 가까운 결제, 방금 추가한 구독이 있으면 그 결제
// - 판은 화면 폭에 다 들어감. 자리와 묶음 계산은 domain/homeBoard.ts
import { useState } from "react";
import { AccessibilityInfo, Text, useWindowDimensions, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import type { HomePayment } from "../domain/home";
import {
  BOARD,
  type BoardPayment,
  buildHomeBoard,
  layoutHomeBoard,
  REST_ID,
} from "../domain/homeBoard";
import { currencySymbol, type DisplayCurrency, formatFigure, formatMoney } from "../domain/money";
import { useTranslation } from "../hooks/useTranslation";
import { countKey } from "../utils/countKey";
import { dateParams } from "../utils/dayLabel";
import { spokenMoney } from "../utils/subscriptionLabels";
import BoardPiece, { RestPiece } from "./BoardPiece";
import ProgressTrack from "./ProgressTrack";
import RestPaymentsSheet from "./RestPaymentsSheet";
import RollingFigure from "./RollingFigure";

interface PaymentBoardProps {
  payments: HomePayment[];
  today: Date;
  display: DisplayCurrency;
  /** 방금 추가한 구독 id. 그 결제를 고름 */
  newSubscriptionId: string | null;
  onOpenSubscription: (subscriptionId: string) => void;
}

type Piece = BoardPayment<HomePayment>;

export default function PaymentBoard({
  payments,
  today,
  display,
  newSubscriptionId,
  onOpenSubscription,
}: PaymentBoardProps) {
  const { t } = useTranslation();
  const width = useWindowDimensions().width - BOARD.inset * 2;
  const board = buildHomeBoard(payments, today, display);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [seenNewId, setSeenNewId] = useState<string | null>(null);
  // 저장 직후에는 id가 목록보다 먼저 올 수 있으므로, 그 구독의 조각이 실제로 생겼을 때 한 번만 고름
  const fresh = board.pieces.find((p) => p.payment.isNew);
  if (newSubscriptionId == null) {
    if (seenNewId != null) setSeenNewId(null);
  } else if (newSubscriptionId !== seenNewId && fresh) {
    setSeenNewId(newSubscriptionId);
    setSelectedId(fresh.payment.id);
  }
  // 고른 결제가 사라졌으면(삭제, 날짜 변경, 묶음으로 들어감) 가장 가까운 결제로
  const selected = (board.pieces.find((p) => p.payment.id === selectedId) ?? board.pieces[0]) as
    | Piece
    | undefined;

  // 연 순간의 목록을 그대로 둠: 시트가 떠 있는 동안 자정이 지나도 내용이 갑자기 바뀌지 않음
  const [sheetPayments, setSheetPayments] = useState<HomePayment[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);

  if (!selected) {
    return (
      <View className="mx-4 p-4 rounded-panel bg-surface">
        <Text className="type-callout text-ink-2">{t("home.blocks.none")}</Text>
      </View>
    );
  }

  const rects = new Map(
    layoutHomeBoard(board, width, selected.payment.id).map((r) => [r.id, r] as const),
  );
  const restRect = rects.get(REST_ID);

  const dateLabelOf = (p: Piece) => t("home.blocks.dateFull", dateParams(p.date, t));
  const untilLabel = (p: Piece) =>
    [
      t("home.blocks.a11yUntil", {
        date: dateLabelOf(p),
        amount: spokenMoney(p.cumulative, display, t),
      }),
      p.share == null ? null : t("home.blocks.a11yShare", { percent: String(p.share) }),
    ]
      .filter(Boolean)
      .join(", ");
  const pieceLabel = (p: Piece, open: boolean) => {
    const { payment } = p;
    const status = payment.isNew ? "new" : payment.changed ? "changed" : null;
    return [
      status && t(`home.blocks.${status}`),
      t("home.blocks.a11yBlock", {
        date: dateLabelOf(p),
        names: payment.name,
        amount:
          payment.amount != null
            ? spokenMoney(payment.amount, display, t)
            : spokenMoney(payment.price, payment.currency, t),
        when:
          payment.daysUntil === 0
            ? t("home.blocks.a11yToday")
            : t(countKey("home.blocks.a11yInDays", payment.daysUntil), {
                days: String(payment.daysUntil),
              }),
      }),
      open && t("home.blocks.a11yExpanded"),
    ]
      .filter(Boolean)
      .join(", ");
  };

  const select = (p: Piece) => {
    setSelectedId(p.payment.id);
    // 같은 버튼이 그대로 남아 초점이 유지되므로, 커진 것과 아래 금액이 바뀐 것만 알려 줌
    AccessibilityInfo.announceForAccessibility(
      `${t("home.blocks.a11yExpanded")}, ${untilLabel(p)}`,
    );
  };

  const restCount = String(board.rest.length);
  return (
    <View>
      <View className="mx-4" style={{ height: BOARD.height }}>
        {board.pieces.map((piece, i) => {
          const { payment } = piece;
          const rect = rects.get(payment.id);
          if (!rect) return null;
          const open = payment.id === selected.payment.id;
          const openRect = layoutHomeBoard(board, width, payment.id).find(
            (r) => r.id === payment.id,
          );
          return (
            <BoardPiece
              key={payment.id}
              payment={payment}
              rect={rect}
              openWidth={openRect?.width ?? rect.width}
              order={i}
              open={open}
              // 환산할 수 있으면 표시 통화, 없으면 원래 통화 금액
              amount={
                payment.amount != null
                  ? formatMoney(payment.amount, display)
                  : formatMoney(payment.price, payment.currency)
              }
              dday={
                payment.daysUntil === 0
                  ? t("home.route.todayPayment")
                  : t("home.route.dDay", { days: String(payment.daysUntil) })
              }
              label={pieceLabel(piece, open)}
              hint={t(open ? "home.blocks.a11yOpenDetail" : "home.blocks.a11yOpenDay")}
              onPress={() => (open ? onOpenSubscription(payment.subscriptionId) : select(piece))}
            />
          );
        })}
        {restRect ? (
          <RestPiece
            rect={restRect}
            order={board.pieces.length}
            count={t("home.blocks.moreShort", { count: restCount })}
            amount={board.restTotal == null ? null : formatMoney(board.restTotal, display)}
            label={[
              t("home.blocks.a11yMore", { count: restCount }),
              board.restTotal == null ? null : spokenMoney(board.restTotal, display, t),
            ]
              .filter(Boolean)
              .join(", ")}
            onPress={() => {
              setSheetPayments(board.rest);
              setSheetOpen(true);
            }}
          />
        ) : null}
      </View>

      <DueByDay piece={selected} display={display} accessibilityLabel={untilLabel(selected)} />

      <RestPaymentsSheet
        visible={sheetOpen}
        payments={sheetPayments}
        today={today}
        display={display}
        onClose={() => setSheetOpen(false)}
        onOpenSubscription={onOpenSubscription}
      />
    </View>
  );
}

/** "11월 25일까지 빠져나가요 / ₩7,890 / 30일 결제의 10%" + 진행 막대 */
function DueByDay({
  piece,
  display,
  accessibilityLabel,
}: {
  piece: Piece;
  display: DisplayCurrency;
  accessibilityLabel: string;
}) {
  const { t } = useTranslation();
  const share = piece.share ?? 0;
  const fill = useSharedValue(share);

  return (
    <View className="px-5 mt-5" accessible accessibilityLabel={accessibilityLabel}>
      <Text className="type-callout text-ink-2" maxFontSizeMultiplier={1.5}>
        {t("home.blocks.until", dateParams(piece.date, t))}
      </Text>
      <View className="flex-row items-end justify-between gap-3">
        <View className="flex-row items-end">
          <Text className="type-title-medium text-ink-3 mr-0.5 mb-1" maxFontSizeMultiplier={1.2}>
            {currencySymbol(display)}
          </Text>
          <RollingFigure
            value={formatFigure(piece.cumulative, display)}
            className="type-large-title text-ink"
            lineHeight={41}
          />
        </View>
        {piece.share == null ? null : (
          <Text
            className="type-footnote-medium text-ink-2 shrink text-right mb-2"
            maxFontSizeMultiplier={1.3}
          >
            {t("home.blocks.share", { percent: String(piece.share) })}
          </Text>
        )}
      </View>
      <View className="mt-2">
        <ProgressTrack
          percent={share}
          fill={fill}
          fillClassName="bg-brand"
          trackClassName="bg-control-fill"
        />
      </View>
    </View>
  );
}
