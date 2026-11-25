// iOS 상단 줄의 추가 버튼: 44pt 민트 원 + on-brand 더하기 (DESIGN.md "iOS add")

import { Button as HeroButton } from "heroui-native";
import { Plus } from "lucide-react-native";
import { Platform } from "react-native";
import { useTokenColors } from "./useTokenColors";

interface AddButtonProps {
  onPress: () => void;
  accessibilityLabel: string;
}

export default function AddButton({ onPress, accessibilityLabel }: AddButtonProps) {
  const { onBrand } = useTokenColors();
  return (
    <HeroButton
      isIconOnly
      onPress={onPress}
      feedbackVariant={Platform.OS === "android" ? "scale-ripple" : "scale-highlight"}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="size-11 p-0 rounded-circle bg-brand"
    >
      <Plus size={24} strokeWidth={2} color={onBrand} />
    </HeroButton>
  );
}
