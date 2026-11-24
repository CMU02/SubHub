// 분석 빈 상태 (Figma v2/Analytics/EmptyCard): 오늘 점에서 빈 회색 정류장까지 이어진 짧은 점선 노선,
// 제목(Headline ink) · 안내(Callout ink-2) 가운데 정렬, 주 버튼 "구독 추가하기"
import { Text, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";
import { useTokenColors } from "./useTokenColors";
import Button from "./Button";

const STUB_WIDTH = 148;
const STUB_HEIGHT = 16;

/** 148×16: 12pt 오늘 점 → 4pt 민트 점선 → 16pt 빈 정류장(sub-gray 링) */
function RouteStub() {
  const t = useTokenColors();
  const cy = STUB_HEIGHT / 2;
  return (
    <Svg width={STUB_WIDTH} height={STUB_HEIGHT}>
      <Line
        x1={16}
        y1={cy}
        x2={128}
        y2={cy}
        stroke={t.route}
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray="6 8.5"
      />
      <Circle cx={6} cy={cy} r={6} fill={t.todayDot} />
      <Circle cx={140} cy={cy} r={6} fill={t.stopFill} stroke={t.subGray} strokeWidth={4} />
    </Svg>
  );
}

interface AnalyticsEmptyCardProps {
  title: string;
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
}

export default function AnalyticsEmptyCard({
  title,
  subtitle,
  actionLabel,
  onAction,
}: AnalyticsEmptyCardProps) {
  return (
    <View className="mx-4 px-6 py-8 gap-4 items-center rounded-panel bg-surface">
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <RouteStub />
      </View>
      <View className="gap-1 items-center self-stretch">
        <Text className="type-headline text-ink text-center" accessibilityRole="header">
          {title}
        </Text>
        <Text className="type-callout text-ink-2 text-center">{subtitle}</Text>
      </View>
      <Button label={actionLabel} onPress={onAction} />
    </View>
  );
}
