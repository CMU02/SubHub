// iOS 내비게이션 바 (DESIGN.md Navigation → NavBar iOS, Buttons → iOS NavBar buttons)
// 44pt 줄 가운데에 Headline 제목, 양옆에 Liquid Glass 버튼:
// - 뒤로: 44pt 유리 원 + ink 꺾쇠
// - 글자 행동(취소·편집): 44 높이 유리 알약(좌우 14) + Body 17 ink
// - 확인(완료·저장): 같은 알약을 brand로 채우고 on-brand 라벨. 쓸 수 없으면 control-fill + ink-3
// 유리는 OS 효과 대신 glass-fill·glass-stroke·주변 그림자로 그림 (블러 모듈을 따로 넣지 않음)

import { ChevronLeft } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import { useTokenColors } from "./useTokenColors";

// Liquid Glass 주변 그림자 (DESIGN.md Shadow Vocabulary). 유리 재질과 함께일 때만 씀
const GLASS_SHADOW = {
  shadowColor: "#0F172A",
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.1,
  shadowRadius: 12,
} as const;

export type NavBarButton =
  | { kind: "back"; label: string; onPress: () => void }
  | { kind: "text"; label: string; onPress: () => void }
  | { kind: "confirm"; label: string; onPress: () => void; disabled?: boolean };

function GlassButton({ button }: { button: NavBarButton }) {
  const { ink } = useTokenColors();
  const disabled = button.kind === "confirm" && !!button.disabled;
  const shape = button.kind === "back" ? "size-11" : "h-11 px-3.5";
  const fill =
    button.kind === "confirm"
      ? disabled
        ? "bg-control-fill"
        : "bg-brand"
      : "bg-glass-fill border border-glass-stroke";
  return (
    <Pressable
      onPress={button.onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={button.label}
      accessibilityState={{ disabled }}
      hitSlop={4}
      className={`${shape} rounded-circle items-center justify-center ${fill} active:opacity-70`}
      style={disabled ? undefined : GLASS_SHADOW}
    >
      {button.kind === "back" ? (
        <ChevronLeft size={26} strokeWidth={2.25} color={ink} />
      ) : (
        <Text
          maxFontSizeMultiplier={1.2}
          className={
            button.kind === "confirm"
              ? `type-headline ${disabled ? "text-ink-3" : "text-on-brand"}`
              : "type-body-17 text-ink"
          }
        >
          {button.label}
        </Text>
      )}
    </Pressable>
  );
}

interface NavBarProps {
  title: string;
  leading?: NavBarButton;
  trailing?: NavBarButton;
  onLongPressTitle?: () => void;
}

export default function NavBar({ title, leading, trailing, onLongPressTitle }: NavBarProps) {
  return (
    <View className="h-11 flex-row items-center justify-between px-4">
      {/* 제목은 버튼 폭과 상관없이 화면 가운데 */}
      <View className="absolute left-24 right-24 items-center" pointerEvents="box-none">
        <Text
          className="type-headline text-ink"
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
          accessibilityRole="header"
          onLongPress={onLongPressTitle}
        >
          {title}
        </Text>
      </View>
      {leading ? <GlassButton button={leading} /> : <View />}
      {trailing ? <GlassButton button={trailing} /> : <View />}
    </View>
  );
}
