// Android M3 small top app bar: 64dp, Title Medium ink.
// 홈·탭 화면은 제목만. 상세 화면은 왼쪽 내비게이션(뒤로 ←·닫기 ✕)과 오른쪽 행동(아이콘 또는 brand-ink 글자 "저장")

import { ArrowLeft, X } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useTokenColors } from "./useTokenColors";

interface TopAppBarAction {
  label: string;
  onPress: () => void;
  /** 있으면 아이콘 버튼(48), 없으면 글자 버튼 */
  icon?: ReactNode;
  disabled?: boolean;
}

interface TopAppBarProps {
  title: string;
  onLongPressTitle?: () => void;
  navigation?: { kind: "back" | "close"; label: string; onPress: () => void };
  action?: TopAppBarAction;
}

export default function TopAppBar({ title, onLongPressTitle, navigation, action }: TopAppBarProps) {
  const { ink } = useTokenColors();
  const NavIcon = navigation?.kind === "close" ? X : ArrowLeft;
  return (
    <View
      className={`h-16 flex-row items-center ${navigation ? "pl-1" : "pl-4"} ${action ? "pr-1" : "pr-4"}`}
    >
      {navigation ? (
        <Pressable
          onPress={navigation.onPress}
          accessibilityRole="button"
          accessibilityLabel={navigation.label}
          android_ripple={{ color: "#0F172A1F", borderless: true, radius: 24 }}
          className="size-12 items-center justify-center"
        >
          <NavIcon size={24} color={ink} />
        </Pressable>
      ) : null}
      <Text
        className={`type-title-medium text-ink flex-1 ${navigation ? "ml-1" : ""}`}
        numberOfLines={1}
        accessibilityRole="header"
        onLongPress={onLongPressTitle}
      >
        {title}
      </Text>
      {action ? (
        <Pressable
          onPress={action.onPress}
          disabled={action.disabled}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          accessibilityState={{ disabled: !!action.disabled }}
          android_ripple={{ color: "#0F172A1F", borderless: true, radius: 24 }}
          className={
            action.icon
              ? "size-12 items-center justify-center"
              : "h-12 px-3 items-center justify-center"
          }
        >
          {action.icon ?? (
            // 사용할 수 없을 때는 brand-ink 대신 ink (Figma 수정 오류 상태)
            <Text className={`type-body-strong ${action.disabled ? "text-ink" : "text-brand-ink"}`}>
              {action.label}
            </Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}
