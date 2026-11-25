// 분석 순위 행 (DESIGN.md Components → Analytics Ranking, Figma v2/Analytics/RankRow)
// - 첫 줄: 정류장 링(16, stop-fill 원판 + 4pt 구독 색 링) + 이름(Body Strong) [+ 카테고리 구독 수 Footnote Medium ink-3]
//   오른쪽 정렬 금액(Body Strong), 외화·연간·주간이면 그 아래 Footnote ink-2 줄
// - 둘째 줄: 6pt 비율 막대. surface-2 트랙 위에 구독 색 채움, 길이는 가장 비싼 행 대비
//   카테고리에 구독이 여럿이면 링이 겹치고 막대가 구독별 색 조각으로 나뉨
// - 셋째 줄: "35% · 누적 35%" (Caption Strong ink-2 · Caption ink-3)
// 막대와 링은 장식이라 스크린 리더는 행 전체를 한 문장으로 읽음
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useTokenColors } from "./useTokenColors";

const RING_SIZE = 16;
/** 겹쳐 그리는 링 최대 개수 (그보다 많은 구독은 막대 조각으로만 보임) */
const MAX_RINGS = 3;

export interface ShareSegment {
  color: string;
  /** 조각 비중 (이 행 안에서의 금액) */
  weight: number;
}

interface RankRowProps {
  name: string;
  /** 카테고리 행의 "2개" */
  countLabel?: string;
  amount: string;
  /** 금액 아래 줄들: "≈ ₩29,000", "연 ₩120,000" */
  subLines?: string[];
  /** 링 색 (금액 큰 순) */
  colors: string[];
  segments: ShareSegment[];
  /** 막대 길이 0~1 */
  barRatio: number;
  shareLabel: string;
  cumulativeLabel: string;
  /** 위쪽 구분선 (첫 행과 울타리 바로 다음 행은 없음) */
  topRule: boolean;
  onPress?: () => void;
  accessibilityLabel: string;
}

/** 분석용 정류장 링: 원판 + 안쪽 4pt 구독 색 링 */
export function RouteRing({ color }: { color: string }) {
  const { stopFill } = useTokenColors();
  const c = RING_SIZE / 2;
  return (
    <Svg width={RING_SIZE} height={RING_SIZE}>
      <Circle cx={c} cy={c} r={c - 2} fill={stopFill} stroke={color} strokeWidth={4} />
    </Svg>
  );
}

function Rings({ colors }: { colors: string[] }) {
  const shown = colors.slice(0, MAX_RINGS);
  return (
    <View className="flex-row items-center">
      {shown.map((color, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 겹쳐 그리는 색 고리는 순서가 곧 위치이고 같은 색이 겹칠 수 있음
        <View key={i} className={i < shown.length - 1 ? "-mr-1.5" : ""}>
          <RouteRing color={color} />
        </View>
      ))}
    </View>
  );
}

function ShareBar({ segments, ratio }: { segments: ShareSegment[]; ratio: number }) {
  const width = `${Math.max(0, Math.min(1, ratio)) * 100}%` as const;
  return (
    <View className="h-1.5 rounded-chip bg-surface-2 overflow-hidden flex-row">
      <View className="h-full rounded-chip overflow-hidden flex-row" style={{ width }}>
        {segments.map((segment, i) => (
          <View
            // biome-ignore lint/suspicious/noArrayIndexKey: 비율 막대 구간은 순서가 곧 위치
            key={i}
            className="h-full"
            style={{
              flex: segments.length > 1 ? segment.weight : 1,
              backgroundColor: segment.color,
            }}
          />
        ))}
      </View>
    </View>
  );
}

function RowShell({
  onPress,
  accessibilityLabel,
  children,
}: {
  onPress?: () => void;
  accessibilityLabel: string;
  children: ReactNode;
}) {
  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="bg-surface active:bg-surface-2"
    >
      {children}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={accessibilityLabel}>
      {children}
    </View>
  );
}

export default function RankRow({
  name,
  countLabel,
  amount,
  subLines = [],
  colors,
  segments,
  barRatio,
  shareLabel,
  cumulativeLabel,
  topRule,
  onPress,
  accessibilityLabel,
}: RankRowProps) {
  return (
    <RowShell onPress={onPress} accessibilityLabel={accessibilityLabel}>
      {topRule ? <View className="h-px mx-4 bg-separator" /> : null}
      <View className="px-4 py-3 gap-2">
        <View className="flex-row items-start gap-3">
          <View className="flex-1 min-w-0 flex-row items-center gap-3">
            <Rings colors={colors} />
            <Text className="type-body-strong text-ink shrink" numberOfLines={1}>
              {name}
            </Text>
            {countLabel ? (
              <Text className="type-footnote-medium text-ink-3">{countLabel}</Text>
            ) : null}
          </View>
          <View className="items-end">
            <Text className="type-body-strong text-ink text-right">{amount}</Text>
            {subLines.map((line) => (
              <Text key={line} className="type-footnote text-ink-2 text-right">
                {line}
              </Text>
            ))}
          </View>
        </View>
        <View className="gap-1">
          <ShareBar segments={segments} ratio={barRatio} />
          <View className="flex-row gap-1">
            <Text className="type-caption-strong text-ink-2">{shareLabel}</Text>
            <Text className="type-caption text-ink-3">·</Text>
            <Text className="type-caption text-ink-3">{cumulativeLabel}</Text>
          </View>
        </View>
      </View>
    </RowShell>
  );
}
