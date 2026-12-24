// 판에서 "외 n개" 조각을 누르면 여는 묶인 결제 목록 (DESIGN.md "Payment Board" → Rest sheet)
import { useRef } from "react";
import { Platform, Text, View } from "react-native";
import type { HomePayment } from "../domain/home";
import { type DisplayCurrency, formatMoney, roundMoney } from "../domain/money";
import { useTranslation } from "../hooks/useTranslation";
import { dateParams, ddayLabel } from "../utils/dayLabel";
import ListGroup from "./ListGroup";
import Sheet, { SheetHeader, SheetScrollView } from "./Sheet";
import SubscriptionRow from "./SubscriptionRow";

const IS_ANDROID = Platform.OS === "android";

interface RestPaymentsSheetProps {
  visible: boolean;
  /** 결제일 순. 내려가는 동안에도 내용이 남아 있도록 닫힌 뒤에도 마지막 목록을 넘김 */
  payments: HomePayment[];
  today: Date;
  display: DisplayCurrency;
  onClose: () => void;
  onOpenSubscription: (subscriptionId: string) => void;
}

export default function RestPaymentsSheet({
  visible,
  payments,
  today,
  display,
  onClose,
  onOpenSubscription,
}: RestPaymentsSheetProps) {
  const { t } = useTranslation();
  // iOS는 시트가 내려가는 중에 화면을 옮기면 어색하므로 완전히 내려간 뒤에 상세로 감
  const pending = useRef<string | null>(null);
  if (payments.length === 0) return null;
  const title = t("home.blocks.restTitle", { count: String(payments.length) });
  const known = payments.filter((p) => p.amount != null);
  const total = roundMoney(
    known.reduce((sum, p) => sum + (p.amount ?? 0), 0),
    display,
  );

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onClosed={() => {
        const id = pending.current;
        pending.current = null;
        if (id) onOpenSubscription(id);
      }}
      androidGround="grouped"
      accessibilityLabel={title}
    >
      <SheetHeader title={title} onClose={onClose} closeLabel={t("common.close")} />
      <View
        className={`flex-row items-baseline justify-between pb-3 ${IS_ANDROID ? "px-6" : "px-5"}`}
      >
        <Text className="type-callout text-ink-2">{t("home.list.order")}</Text>
        {known.length === 0 ? null : (
          <Text className="type-title-medium text-ink">{formatMoney(total, display)}</Text>
        )}
      </View>
      <SheetScrollView>
        <ListGroup>
          {payments.map((p) => {
            const date = new Date(
              today.getFullYear(),
              today.getMonth(),
              today.getDate() + p.daysUntil,
            );
            const detail = t("home.blocks.daysLeft", {
              date: t("detail.dateShort", dateParams(date, t)),
              dday: ddayLabel(p.daysUntil, t),
            });
            const amount = formatMoney(p.price, p.currency);
            const converted =
              p.amount != null && p.currency.toUpperCase() !== display
                ? t("home.list.converted", { amount: formatMoney(p.amount, display) })
                : undefined;
            const changedLabel = p.changed ? t("home.blocks.changed") : undefined;
            return (
              <SubscriptionRow
                key={p.id}
                name={p.name}
                detail={detail}
                amount={amount}
                converted={converted}
                color={p.color}
                icon={p.icon}
                changedLabel={changedLabel}
                onPress={() => {
                  pending.current = p.subscriptionId;
                  onClose();
                }}
                accessibilityLabel={[changedLabel, p.name, detail, amount, converted]
                  .filter(Boolean)
                  .join(", ")}
              />
            );
          })}
        </ListGroup>
      </SheetScrollView>
    </Sheet>
  );
}
