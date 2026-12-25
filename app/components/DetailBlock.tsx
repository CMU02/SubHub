// 구독 상세의 큰 블록과 1년 카드 (DESIGN.md "Detail Block")
// - 블록: 홈에서 펼친 카드가 더 커진 모습. 같은 색 위에 아이콘, D-n, 이름, 금액, 결제일 문장
//   막대는 지난 결제에서 다음 결제까지 온 정도. 이름과 금액은 서로 다른 줄이라 긴 금액이 이름을 밀지 않음
// - 1년 카드: 1년이면 얼마인지(연간 구독은 한 달)와 전체 구독료에서 차지하는 비율
import { boardColor } from "@subhub/shared";
import { Text, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import { MOTION } from "../constants/motion";
import type { DetailModel } from "../domain/detail";
import { type DisplayCurrency, formatMoney } from "../domain/money";
import { FALLBACK_TILE_COLOR } from "../domain/tileGlyph";
import { useTranslation } from "../hooks/useTranslation";
import type { Subscription } from "../types/Subscription";
import { countKey } from "../utils/countKey";
import { dateParams, ddayLabel } from "../utils/dayLabel";
import { spokenMoney } from "../utils/subscriptionLabels";
import ProgressTrack from "./ProgressTrack";
import SubscriptionGlyph from "./SubscriptionGlyph";
import { useTokenColors } from "./useTokenColors";

// 구독 색 위의 글자와 막대 (boardColor가 밝은 색에는 짙은 글자를 고름)
const TONE = {
  dark: { ink: "text-on-light-tile", fill: "bg-on-light-tile", track: "bg-on-light-tile/20" },
  light: { ink: "text-on-sub", fill: "bg-on-sub", track: "bg-on-sub/30" },
} as const;

const BIG = { maxFontSizeMultiplier: 1.2, numberOfLines: 1 } as const;

interface DetailBlockProps {
  subscription: Subscription;
  model: DetailModel;
  today: Date;
  display: DisplayCurrency;
  fill: SharedValue<number>;
}

export function DetailBlock({ subscription: sub, model, today, display, fill }: DetailBlockProps) {
  const { t } = useTranslation();
  const { onLightTile, onSub } = useTokenColors();
  const { background, text } = boardColor(sub.color || FALLBACK_TILE_COLOR);
  const tone = TONE[text];
  const currency = (sub.currency || "KRW").toUpperCase();
  const { payment, converted } = model;

  const payLine = (key: string, date: Date) =>
    t(
      date.getFullYear() === today.getFullYear() ? `detail.${key}` : `detail.${key}Year`,
      dateParams(date, t),
    );
  // 오늘 결제면 D-n 자리에 이미 "오늘 결제"가 있으므로 그다음 결제일을 알려 줌
  const line = !payment
    ? t("detail.noPayday")
    : payment.daysUntil > 0
      ? payLine("paysOn", payment.date)
      : payment.following
        ? payLine("paysNext", payment.following)
        : null;
  const when = !payment
    ? null
    : payment.daysUntil === 0
      ? t("home.blocks.a11yToday")
      : t(countKey("home.blocks.a11yInDays", payment.daysUntil), {
          days: String(payment.daysUntil),
        });
  const label = [
    sub.serviceName,
    spokenMoney(sub.price, currency, t),
    converted == null
      ? null
      : t("detail.a11y.converted", { amount: spokenMoney(converted, display, t) }),
    when,
    line,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <View
      accessible
      accessibilityLabel={label}
      className="mx-4 mt-2 rounded-circle p-5"
      // 구독 색은 사용자 데이터라 인라인 style로 칠함
      style={{ backgroundColor: background }}
    >
      <View className="flex-row items-start justify-between gap-3">
        <SubscriptionGlyph
          icon={sub.icon}
          size={40}
          color={text === "dark" ? onLightTile : onSub}
        />
        {payment ? (
          <Text
            {...BIG}
            adjustsFontSizeToFit
            className={`type-large-title figure-edge text-right shrink ${tone.ink}`}
          >
            {ddayLabel(payment.daysUntil, t)}
          </Text>
        ) : null}
      </View>
      <Text
        className={`type-headline mt-5 ${tone.ink}`}
        numberOfLines={2}
        lineBreakStrategyIOS="hangul-word"
        maxFontSizeMultiplier={1.5}
      >
        {sub.serviceName}
      </Text>
      <Text {...BIG} adjustsFontSizeToFit className={`type-display ${tone.ink}`}>
        {formatMoney(sub.price, currency)}
      </Text>
      {converted == null ? null : (
        <Text className={`type-callout ${tone.ink}`}>
          {t("home.list.converted", { amount: formatMoney(converted, display) })}
        </Text>
      )}
      {line ? <Text className={`type-callout mt-2 ${tone.ink}`}>{line}</Text> : null}
      {payment ? (
        <View className="mt-3.5">
          <ProgressTrack
            percent={payment.progress * 100}
            fill={fill}
            fillClassName={tone.fill}
            trackClassName={tone.track}
            delay={MOTION.enter}
          />
        </View>
      ) : null}
    </View>
  );
}

export function EquivalentCard({ model, fill }: { model: DetailModel; fill: SharedValue<number> }) {
  const { t } = useTranslation();
  const { equivalent, share } = model;
  const title = t(equivalent.period === "year" ? "detail.perYear" : "detail.perMonth");
  const shareText = share == null ? null : t("detail.shareOfTotal", { percent: String(share) });
  return (
    <View
      accessible
      accessibilityLabel={[
        `${title} ${spokenMoney(equivalent.amount, equivalent.currency, t)}`,
        shareText,
      ]
        .filter(Boolean)
        .join(", ")}
      className="mx-4 mt-4 px-4 py-3.5 rounded-panel bg-surface"
    >
      <Text className="type-callout text-ink-2">{title}</Text>
      <View className="flex-row flex-wrap items-baseline justify-between gap-x-3 mt-1">
        <Text {...BIG} className="type-title-medium text-ink">
          {formatMoney(equivalent.amount, equivalent.currency)}
        </Text>
        {shareText ? <Text className="type-callout text-ink-2">{shareText}</Text> : null}
      </View>
      {share == null ? null : (
        <View className="mt-3">
          <ProgressTrack
            percent={share}
            fill={fill}
            fillClassName="bg-ink"
            trackClassName="bg-control-fill"
            delay={MOTION.enter}
          />
        </View>
      )}
    </View>
  );
}
