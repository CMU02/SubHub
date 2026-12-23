// 하루에 결제가 4개 이상일 때 "외 n개"를 누르면 여는 그날 전체 목록 (DESIGN.md "Payment Blocks" → Day sheet)
import { useRef } from "react";
import { Platform, Text, View } from "react-native";
import type { HomePayment } from "../domain/home";
import type { DayBlock } from "../domain/homeBlocks";
import { type DisplayCurrency, formatMoney } from "../domain/money";
import { useTranslation } from "../hooks/useTranslation";
import { dateParams, ddayLabel } from "../utils/dayLabel";
import ListGroup from "./ListGroup";
import Sheet, { SheetHeader, SheetScrollView } from "./Sheet";
import SubscriptionRow from "./SubscriptionRow";

const IS_ANDROID = Platform.OS === "android";

interface DayPaymentsSheetProps {
  visible: boolean;
  /** 내려가는 동안에도 내용이 남아 있도록 닫힌 뒤에도 마지막 날을 넘김 */
  block: DayBlock<HomePayment> | null;
  display: DisplayCurrency;
  onClose: () => void;
  onOpenSubscription: (subscriptionId: string) => void;
}

export default function DayPaymentsSheet({
  visible,
  block,
  display,
  onClose,
  onOpenSubscription,
}: DayPaymentsSheetProps) {
  const { t } = useTranslation();
  // iOS는 시트가 내려가는 중에 화면을 옮기면 어색하므로 완전히 내려간 뒤에 상세로 감
  const pending = useRef<string | null>(null);
  if (!block) return null;
  const title = t("home.blocks.dateFull", dateParams(block.date, t));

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
        <Text className="type-callout text-ink-2">
          {t("home.blocks.dayCount", {
            count: String(block.members.length),
            dday: ddayLabel(block.daysUntil, t),
          })}
        </Text>
        {block.total == null ? null : (
          <Text className="type-title-medium text-ink">{formatMoney(block.total, display)}</Text>
        )}
      </View>
      <SheetScrollView>
        <ListGroup>
          {block.members.map((p) => {
            const amount = formatMoney(p.price, p.currency);
            const converted =
              p.amount != null && p.currency.toUpperCase() !== display
                ? t("home.list.converted", { amount: formatMoney(p.amount, display) })
                : undefined;
            const status = p.isNew
              ? t("home.blocks.new")
              : p.changed
                ? t("home.blocks.changed")
                : undefined;
            return (
              <SubscriptionRow
                key={p.id}
                name={p.name}
                amount={amount}
                converted={converted}
                color={p.color}
                icon={p.icon}
                changedLabel={p.changed ? t("home.blocks.changed") : undefined}
                onPress={() => {
                  pending.current = p.subscriptionId;
                  onClose();
                }}
                accessibilityLabel={[status, p.name, amount, converted].filter(Boolean).join(", ")}
              />
            );
          })}
        </ListGroup>
      </SheetScrollView>
    </Sheet>
  );
}
