// v2 버튼 (DESIGN.md Components → Buttons): 48 높이, 좌우 24, panel 모서리, Body Strong 라벨
// - primary: 민트 채움 + on-brand 라벨. 화면의 주 행동 ("AI 사진 촬영")
// - secondary: iOS는 control-fill + ink, Android는 M3 tonal(brand-container)
//   쓸 수 없을 때: 바탕은 DESIGN.md대로(iOS control-fill, Android ink 12%) 두고 라벨만 ink-2로 올림.
//   명세의 라벨(iOS ink-3, Android ink 38%)은 iOS 다크 4.05:1, Android 2.33~2.88:1이라 이유를 알리는 글자로 읽기 어려움.
//   ink-2는 네 경우 모두 4.5:1 이상 (iOS 5.88/5.67, Android 5.38/6.12)
// - outline: 투명 + 1px ink-3 테두리 + ink 라벨 ("직접 입력")

import { Button as HeroButton } from "heroui-native";
import { Platform } from "react-native";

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
  // 쓸 수 없는 Primary도 같은 이유로 ink-2 (AI 촬영 횟수 소진 시트의 "오늘 광고로 받을 수 있는 횟수를 다 썼어요"처럼 이유를 라벨로 보여 줌)
  primary: { on: "text-on-brand", off: "text-ink-2" },
  secondary: {
    on: "ios:text-ink android:text-on-brand-container",
    off: "text-ink-2",
  },
  outline: { on: "text-ink", off: "text-ink-3" },
};

// HeroUI 변형은 눌림 효과만 빌리고 색·크기는 위 토큰 클래스로 덮어씀
// HeroUI는 쓸 수 없을 때 버튼 전체를 반투명(disabled:element-disabled)으로 만들므로 disabled:opacity-100으로 되돌리고
// 쓸 수 없는 상태는 위 off 색으로만 그림 (반투명이 겹치면 라벨 대비가 2:1대로 떨어짐)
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
      className={`h-12 px-6 rounded-panel opacity-100 disabled:opacity-100 ${ROOT[variant][state]} ${className}`}
    >
      <HeroButton.Label numberOfLines={1} className={`type-body-strong ${LABEL[variant][state]}`}>
        {label}
      </HeroButton.Label>
    </HeroButton>
  );
}
