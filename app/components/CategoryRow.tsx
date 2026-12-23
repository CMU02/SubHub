// 분석의 카테고리 행과 타일. 구독 행(SubscriptionRow)과 같은 배치지만 들어갈 화면이 없어 버튼이 아님
// 구독 색은 구독을 알아보는 표시이므로 카테고리 타일은 중립색으로 둠
import { LayoutGrid } from "lucide-react-native";
import { Text, View } from "react-native";
import { getIconById } from "./Icons";
import { useTokenColors } from "./useTokenColors";

const ICON_OF: Record<string, string> = {
  streaming: "tv",
  music: "music",
  cloud: "cloud",
  productivity: "briefcase",
  shopping: "shopping",
};

const BOX = { xs: "size-7 rounded-thumb", md: "size-9 rounded-tile" } as const;
const GLYPH = { xs: 16, md: 20 } as const;

export function CategoryTile({ category, size = "md" }: { category: string; size?: "xs" | "md" }) {
  const { ink2 } = useTokenColors();
  const Glyph = getIconById(ICON_OF[category] ?? "")?.Icon ?? LayoutGrid;
  return (
    <View
      className={`${BOX[size]} items-center justify-center bg-control-fill`}
      importantForAccessibility="no-hide-descendants"
    >
      <Glyph size={GLYPH[size]} color={ink2} />
    </View>
  );
}

/** 막대 여러 개를 묶은 자리 ("+4") */
export function FoldedTile({ label }: { label: string }) {
  return (
    <View className="h-7 min-w-7 px-1 rounded-thumb items-center justify-center bg-control-fill">
      <Text className="type-caption-strong text-ink-2" allowFontScaling={false} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

interface CategoryRowProps {
  category: string;
  name: string;
  detail: string;
  amount: string;
  accessibilityLabel: string;
}

export default function CategoryRow({
  category,
  name,
  detail,
  amount,
  accessibilityLabel,
}: CategoryRowProps) {
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      className="min-h-16 flex-row items-center gap-3 px-4 py-2"
    >
      <CategoryTile category={category} />
      <View className="flex-1 min-w-0">
        <Text className="type-body-strong text-ink" numberOfLines={1}>
          {name}
        </Text>
        <Text className="type-footnote text-ink-2" numberOfLines={1}>
          {detail}
        </Text>
      </View>
      <Text className="type-body-strong text-ink text-right">{amount}</Text>
    </View>
  );
}
