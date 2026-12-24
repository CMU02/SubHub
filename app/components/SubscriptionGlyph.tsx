// 구독 아이콘의 글리프만 (타일 없음). 구독 색을 바탕으로 칠한 면 위에 얹음 (홈의 판, 상세 블록)
import { LayoutGrid } from "lucide-react-native";
import { getIconById } from "./Icons";

export default function SubscriptionGlyph({
  icon,
  size,
  color,
}: {
  icon?: string;
  size: number;
  color: string;
}) {
  const Glyph = getIconById(icon || "")?.Icon ?? LayoutGrid;
  return <Glyph size={size} color={color} />;
}
