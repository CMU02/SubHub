// 노선도 정류장 그림 (DESIGN.md "Route Map" → Stop states)
// - 정류장: 16pt 원판 + 4pt 구독 색 링 + 항상 1px ink-3 바깥 선 (밝은 구독 색도 카드 위에서 3:1)
//   원판은 stop-fill(라이트는 흰색, 다크는 surface)이라 선 위의 "구멍"처럼 보임
// - 묶음: 링을 반씩 나눔 (3개 이상이면 두 번째 반은 sub-gray)
// - 점(Dot): 라벨 없는 10pt 작은 정류장
// - 오늘 점: 18pt 단색 today-dot. 오늘·내일 결제가 합쳐지면 24pt로 커지고 구독 색 링을 두름
// - 요금 변경: changed-ink 2px 바깥 링 / 새 정류장: brand-ink 2px 바깥 링 (28)
import { Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useTokenColors } from "./useTokenColors";

export const STOP_SIZE = 18;
export const DOT_SIZE = 12;
export const TODAY_SIZE = 18;
export const ORIGIN_SIZE = 24;
const CHANGED_SIZE = 24;
const NEW_SIZE = 28;

type DiscKind = "stop" | "dot" | "origin";

interface StopDiscProps {
  /** 링 색. 2개면 오른쪽 반이 첫 번째, 왼쪽 반이 두 번째 */
  colors: string[];
  kind?: DiscKind;
  changed?: boolean;
  isNew?: boolean;
}

/** 원판 바깥 지름 (바깥 링 포함). 배치할 때 중심을 맞추는 데 씀 */
export const discSize = ({ kind = "stop", changed, isNew }: Omit<StopDiscProps, "colors">) =>
  isNew
    ? NEW_SIZE
    : changed
      ? CHANGED_SIZE
      : kind === "dot"
        ? DOT_SIZE
        : kind === "origin"
          ? ORIGIN_SIZE
          : STOP_SIZE;

const halfPath = (c: number, r: number, side: "right" | "left") =>
  side === "right"
    ? `M ${c} ${c - r} A ${r} ${r} 0 0 1 ${c} ${c + r} Z`
    : `M ${c} ${c + r} A ${r} ${r} 0 0 1 ${c} ${c - r} Z`;

export function StopDisc({ colors, kind = "stop", changed, isNew }: StopDiscProps) {
  const t = useTokenColors();
  const size = discSize({ kind, changed, isNew });
  const c = size / 2;
  const disc = kind === "dot" ? DOT_SIZE : kind === "origin" ? ORIGIN_SIZE : STOP_SIZE;
  const ring = kind === "dot" ? 3 : 4;
  const outer = disc / 2 - 1; // 바깥 1px은 ink-3 선
  const center = kind === "origin" ? t.todayDot : t.stopFill;
  const [first, second] = colors;

  return (
    <Svg width={size} height={size}>
      {isNew || changed ? (
        <Circle
          cx={c}
          cy={c}
          r={c - 1}
          fill={t.stopFill}
          stroke={isNew ? t.brandInk : t.changedInk}
          strokeWidth={2}
        />
      ) : null}
      <Circle cx={c} cy={c} r={disc / 2} fill={t.ink3} />
      {second ? (
        <>
          <Path d={halfPath(c, outer, "right")} fill={first} />
          <Path d={halfPath(c, outer, "left")} fill={second} />
        </>
      ) : (
        <Circle cx={c} cy={c} r={outer} fill={first} />
      )}
      <Circle cx={c} cy={c} r={outer - ring} fill={center} />
    </Svg>
  );
}

/** 결제가 합쳐지지 않은 오늘 점 */
export function TodayDot() {
  const t = useTokenColors();
  return (
    <Svg width={TODAY_SIZE} height={TODAY_SIZE}>
      <Circle cx={TODAY_SIZE / 2} cy={TODAY_SIZE / 2} r={TODAY_SIZE / 2} fill={t.todayDot} />
    </Svg>
  );
}

/** 라벨과 정류장을 잇는 1px ink-3 선 */
export function Stem({ x, top, height }: { x: number; top: number; height: number }) {
  return (
    <View
      className="absolute w-px bg-ink-3"
      style={{ left: x - 0.5, top, height: Math.max(0, height) }}
    />
  );
}

/** "+3" 배지: 묶음에 더 들어간 결제 수 */
export function CountBadge({ text }: { text: string }) {
  return (
    <View className="h-5 px-1.5 rounded-full bg-surface-2 border border-ink-3/60 items-center justify-center">
      <Text className="type-caption-strong text-ink" allowFontScaling={false}>
        {text}
      </Text>
    </View>
  );
}
