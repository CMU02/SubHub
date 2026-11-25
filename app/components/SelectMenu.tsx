// 목록에서 하나 고르기 (DESIGN.md Selection → List picks, Overlays → Menu Android)
// HeroUI Select 팝오버를 씀. 트리거 모양은 부르는 쪽이 그림 (iOS FormRow / Android 드롭다운 필드)
// - iOS: 행 오른쪽 아래로 떠오르는 시스템 메뉴. surface-sheet + Liquid Glass 주변 그림자, 선택 항목 앞에 brand-ink 체크
// - Android: 필드 바로 아래 같은 폭의 M3 메뉴. surface-2 + M3 Level 2, 선택 항목 뒤에 brand-ink 체크
// iOS 시트(구독 추가) 안에서는 메뉴를 그 시트 안의 PortalHost에 그림: HeroUI는 트리거 위치를 시트 기준으로 재는데
// 기본 포털은 창 전체 기준이라 시트가 내려온 만큼(약 60pt) 메뉴가 위로 어긋남 (MenuHost 참고)

import { PortalHost, Select } from "heroui-native";
import { Check } from "lucide-react-native";
import { createContext, type ReactNode, useContext, useState } from "react";
import { Platform, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

// iOS 시스템 메뉴(Liquid Glass)의 주변 그림자 / Android M3 Level 2 (DESIGN.md Shadow Vocabulary)
const MENU_SHADOW = IS_ANDROID
  ? { boxShadow: "0 1px 2px rgba(0,0,0,0.30), 0 2px 6px 2px rgba(0,0,0,0.15)" }
  : { boxShadow: "0 8px 24px rgba(15,23,42,0.10)" };

const MenuHostContext = createContext<string | undefined>(undefined);

/**
 * 이 아래의 SelectMenu를 여기에 그림. 시트처럼 창 원점과 다른 곳에서 시작하는 화면의 뿌리에 둠
 * HeroUI는 메뉴가 화면 밖으로 나가지 않게 창 높이와 안전 영역으로 경계를 잡으므로,
 * 이 안에서는 안전 영역을 "시트 높이 기준"으로 바꿔 넘김 (아래 행의 메뉴가 시트 아래로 잘리지 않게)
 */
export function MenuHost({ name, children }: { name: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [hostHeight, setHostHeight] = useState(windowHeight);
  const hostInsets = {
    ...insets,
    top: 0,
    bottom: insets.bottom + Math.max(0, windowHeight - hostHeight),
  };
  return (
    <MenuHostContext.Provider value={name}>
      <View style={styles.fill} onLayout={(e) => setHostHeight(e.nativeEvent.layout.height)}>
        {children}
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <SafeAreaInsetsContext.Provider value={hostInsets}>
            <PortalHost name={name} />
          </SafeAreaInsetsContext.Provider>
        </View>
      </View>
    </MenuHostContext.Provider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });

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
  const hostName = useContext(MenuHostContext);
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
      <Select.Portal hostName={hostName} disableFullWindowOverlay={hostName != null}>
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
