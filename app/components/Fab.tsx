// Android 홈의 단일 주 행동: 56dp 민트 FAB, panel 모서리, 그림자 없음 (DESIGN.md "Android FAB")
import { Button as HeroButton } from "heroui-native";
import { Plus } from "lucide-react-native";
import { useTokenColors } from "./useTokenColors";

interface FabProps {
  onPress: () => void;
  accessibilityLabel: string;
  className?: string;
}

export default function Fab({ onPress, accessibilityLabel, className = "" }: FabProps) {
  const { onBrand } = useTokenColors();
  return (
    <HeroButton
      isIconOnly
      onPress={onPress}
      feedbackVariant="scale-ripple"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className={`size-14 p-0 rounded-panel bg-brand ${className}`}
    >
      <Plus size={24} strokeWidth={2} color={onBrand} />
    </HeroButton>
  );
}
