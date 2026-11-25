// 선택한 날의 정류장 카드 (DESIGN.md "Upcoming Calendar and Stop Card" → Stop card)
// - 머리: 날짜 "11월 25일 (수)" + 큰 D-n(Countdown 22, countdown-ink) + 오른쪽 "n건"
// - 행: 구독 색 정류장 링 + 이름(Body Strong) / 상세(Footnote ink-2) + 오른쪽 정렬 금액(외화면 "≈ ₩29,000" 한 줄 더)
// - 결제가 없는 날: 점선 원 + 빈 줄 한 줄
import { Pressable, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { STOP_SIZE, StopDisc } from "./RouteStop";
import { useTokenColors } from "./useTokenColors";

export interface StopCardRow {
  id: string;
  name: string;
  detail: string;
  amount: string;
  converted?: string;
  color: string;
  onPress: () => void;
  accessibilityLabel: string;
}

interface StopCardProps {
  /** "11월 25일 (수)" */
  dateLabel: string;
  /** "D-2" / "오늘 결제". 결제가 없거나 지난 날이면 생략 */
  countdown?: string;
  /** "1건". 결제가 없으면 생략 */
  countLabel?: string;
  /** 머리 줄을 한 문장으로: "11월 25일 수요일, 2일 후, 결제 1건" */
  headerA11y: string;
  rows: StopCardRow[];
  emptyLabel: string;
}

export default function StopCard({
  dateLabel,
  countdown,
  countLabel,
  headerA11y,
  rows,
  emptyLabel,
}: StopCardProps) {
  return (
    <View className="mx-4 pt-4 pb-2 rounded-panel bg-surface overflow-hidden">
      <View
        className="flex-row items-center gap-3 px-4 min-h-[26px]"
        accessible
        accessibilityRole="header"
        accessibilityLabel={headerA11y}
      >
        <Text
          className="type-headline text-ink shrink"
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          {dateLabel}
        </Text>
        {countdown ? (
          <Text className="type-countdown text-countdown-ink" maxFontSizeMultiplier={1.2}>
            {countdown}
          </Text>
        ) : null}
        <View className="flex-1" />
        {countLabel ? (
          <Text className="type-footnote text-ink-2" maxFontSizeMultiplier={1.3}>
            {countLabel}
          </Text>
        ) : null}
      </View>

      <View className="mt-2">
        {rows.length ? (
          rows.map((row) => <Row key={row.id} row={row} />)
        ) : (
          <View className="flex-row items-center gap-3.5 px-4 py-4">
            <EmptyRing />
            <Text className="type-body text-ink-2 flex-1">{emptyLabel}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function Row({ row }: { row: StopCardRow }) {
  return (
    <Pressable
      onPress={row.onPress}
      accessibilityRole="button"
      accessibilityLabel={row.accessibilityLabel}
      className="flex-row items-center gap-3.5 px-4 py-2 active:bg-surface-2"
    >
      <StopDisc colors={[row.color]} />
      <View className="flex-1 min-w-0">
        <Text className="type-body-strong text-ink" numberOfLines={1}>
          {row.name}
        </Text>
        <Text className="type-footnote text-ink-2" numberOfLines={1}>
          {row.detail}
        </Text>
      </View>
      <View className="items-end">
        <Text className="type-body-strong text-ink text-right">{row.amount}</Text>
        {row.converted ? (
          <Text className="type-footnote text-ink-2 text-right">{row.converted}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

/** 결제가 없는 날: 정류장 자리의 점선 원 (ink-3) */
function EmptyRing() {
  const { ink3 } = useTokenColors();
  const c = STOP_SIZE / 2;
  return (
    <Svg width={STOP_SIZE} height={STOP_SIZE}>
      <Circle
        cx={c}
        cy={c}
        r={c - 1}
        fill="none"
        stroke={ink3}
        strokeWidth={1.5}
        strokeDasharray="3 3"
      />
    </Svg>
  );
}
