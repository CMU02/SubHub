// v2 버튼 (DESIGN.md Components → Buttons): 48 높이, 좌우 24, panel 모서리, Body Strong 라벨
// - primary: 민트 채움 + on-brand 라벨. 화면의 주 행동 ("AI 사진 촬영")
// - secondary: iOS는 control-fill + ink, Android는 M3 tonal(brand-container)
// - outline: 투명 + 1px ink-3 테두리 + ink 라벨 ("직접 입력")
import { Platform } from "react-native";
import { Button as HeroButton } from "heroui-native";

export type ButtonVariant = "primary" | "secondary" | "outline";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  className?: string;
  accessibilityHint?: string;
}

// Uniwind는 빌드 때 클래스를 읽으므로 상태별 클래스 문자열을 통째로 둠
const ROOT: Record<ButtonVariant, { on: string; off: string }> = {
  primary: { on: "bg-brand", off: "bg-control-fill" },
  secondary: {
    on: "ios:bg-control-fill android:bg-brand-container",
    off: "ios:bg-control-fill android:bg-ink/12",
  },
  outline: {
    on: "bg-transparent border border-ink-3",
    off: "bg-transparent border border-outline",
  },
};

const LABEL: Record<ButtonVariant, { on: string; off: string }> = {
  primary: { on: "text-on-brand", off: "text-ink-3" },
  secondary: {
    on: "ios:text-ink android:text-on-brand-container",
    off: "ios:text-ink-3 android:text-ink/38",
  },
  outline: { on: "text-ink", off: "text-ink-3" },
};

// HeroUI 변형은 눌림 효과만 빌리고 색·크기는 위 토큰 클래스로 덮어씀
const HERO_VARIANT = { primary: "primary", secondary: "ghost", outline: "outline" } as const;

export default function Button({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  className = "",
  accessibilityHint,
}: ButtonProps) {
  const state = disabled ? "off" : "on";
  return (
    <HeroButton
      variant={HERO_VARIANT[variant]}
      onPress={onPress}
      isDisabled={disabled}
      feedbackVariant={Platform.OS === "android" ? "scale-ripple" : "scale-highlight"}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      className={`h-12 px-6 rounded-panel opacity-100 ${ROOT[variant][state]} ${className}`}
    >
      <HeroButton.Label numberOfLines={1} className={`type-body-strong ${LABEL[variant][state]}`}>
        {label}
      </HeroButton.Label>
    </HeroButton>
  );
}
