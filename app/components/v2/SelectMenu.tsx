// 목록에서 하나 고르기 (DESIGN.md Selection → List picks, Overlays → Menu Android)
// HeroUI Select 팝오버를 씀. 트리거 모양은 부르는 쪽이 그림 (iOS FormRow / Android 드롭다운 필드)
// - iOS: 행 오른쪽 아래로 떠오르는 시스템 메뉴. surface-sheet + Liquid Glass 주변 그림자, 선택 항목 앞에 brand-ink 체크
// - Android: 필드 바로 아래 같은 폭의 M3 메뉴. surface-2 + M3 Level 2, 선택 항목 뒤에 brand-ink 체크
import type { ReactNode } from "react";
import { Platform, Text, View } from "react-native";
import { Select } from "heroui-native";
import { Check } from "lucide-react-native";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

// iOS 시스템 메뉴(Liquid Glass)의 주변 그림자 / Android M3 Level 2 (DESIGN.md Shadow Vocabulary)
const MENU_SHADOW = IS_ANDROID
  ? { boxShadow: "0 1px 2px rgba(0,0,0,0.30), 0 2px 6px 2px rgba(0,0,0,0.15)" }
  : { boxShadow: "0 8px 24px rgba(15,23,42,0.10)" };

export interface SelectMenuOption<T extends string> {
  value: T;
  label: string;
}

interface SelectMenuProps<T extends string> {
  value: T | "";
  options: readonly SelectMenuOption<T>[];
  onChange: (value: T) => void;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** 트리거로 쓸 행. Pressable이어야 함 (Select.Trigger가 onPress를 붙임) */
  children: ReactNode;
}

export default function SelectMenu<T extends string>({
  value,
  options,
  onChange,
  isOpen,
  onOpenChange,
  children,
}: SelectMenuProps<T>) {
  const { brandInk } = useTokenColors();
  const selected = options.find((o) => o.value === value);
  return (
    <Select
      value={selected ? { value: selected.value, label: selected.label } : undefined}
      onValueChange={(option) => {
        if (option && !Array.isArray(option)) onChange(option.value as T);
      }}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      presentation="popover"
    >
      <Select.Trigger variant="unstyled" asChild>
        {children}
      </Select.Trigger>
      <Select.Portal>
        <Select.Overlay className="bg-transparent" />
        <Select.Content
          presentation="popover"
          placement="bottom"
          align={IS_ANDROID ? "start" : "end"}
          width={IS_ANDROID ? "trigger" : 250}
          offset={IS_ANDROID ? 2 : 6}
          alignOffset={0}
          className={
            IS_ANDROID
              ? "p-0 py-2 rounded-chip bg-surface-2"
              : "p-0 py-1.5 rounded-panel bg-surface-sheet"
          }
          style={MENU_SHADOW}
        >
          {options.map((option) => (
            <Select.Item
              key={option.value}
              value={option.value}
              label={option.label}
              className={IS_ANDROID ? "h-12 px-4 py-0 gap-3" : "h-11 pl-3 pr-4 py-0 gap-2"}
              accessibilityRole="menuitem"
            >
              {({ isSelected }) =>
                IS_ANDROID ? (
                  <>
                    <Text className="type-body text-ink flex-1" numberOfLines={1}>
                      {option.label}
                    </Text>
                    {isSelected ? <Check size={22} color={brandInk} /> : null}
                  </>
                ) : (
                  <>
                    <View className="w-5 items-center">
                      {isSelected ? <Check size={17} strokeWidth={2.5} color={brandInk} /> : null}
                    </View>
                    <Text className="type-body-17 text-ink flex-1" numberOfLines={1}>
                      {option.label}
                    </Text>
                  </>
                )
              }
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Portal>
    </Select>
  );
}
