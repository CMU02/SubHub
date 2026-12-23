// Android 추가 버튼과 메뉴 (M3 FAB menu, DESIGN.md Buttons → Android FAB)
// - 56dp 민트 FAB. 누르면 원으로 바뀌며 +가 ×로 돌고, 위로 추가 방법 세 개가 차례로 펼쳐짐
// - 엄지에서 가장 가까운 아래쪽에 AI 사진 촬영을 둠
// - 바깥을 누르거나 뒤로 키, ×로 닫힘. 동작 줄이기에서는 바로 바뀜
import { useIsFocused } from "@react-navigation/native";
import { Camera, type LucideIcon, Pencil, Plus, Search } from "lucide-react-native";
import { type ComponentRef, type Ref, useEffect, useRef } from "react";
import { BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { EASE, MOTION } from "../constants/motion";
import { useMenuFocus } from "../hooks/useMenuFocus";
import { useReduceMotion } from "../hooks/useReduceMotion";
import { useTranslation } from "../hooks/useTranslation";
import { useTokenColors } from "./useTokenColors";

interface AddFabMenuProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onSelectCamera: () => void;
  onSelectManual: () => void;
  onSelectPreset: () => void;
  aiPhotoCount: number;
  /** 횟수 소진 시트가 위에 떠 있음. 메뉴가 닫혀도 초점을 가려진 FAB로 옮기지 않음 */
  covered: boolean;
  /** 화면 아래에서 FAB까지 */
  bottom: number;
  /** Snackbar가 떠 있는 동안 올릴 높이 */
  lift: number;
}

export default function AddFabMenu({
  open,
  onToggle,
  onClose,
  onSelectCamera,
  onSelectManual,
  onSelectPreset,
  aiPhotoCount,
  covered,
  bottom,
  lift,
}: AddFabMenuProps) {
  const { t } = useTranslation();
  const { onBrand, ripple } = useTokenColors();
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    const duration = open ? MOTION.menuOpen : MOTION.menuClose;
    progress.set(withTiming(open ? 1 : 0, { duration: reduceMotion ? 0 : duration, easing: EASE }));
  }, [open, progress, reduceMotion]);

  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [open, onClose]);

  const firstItemRef = useRef<ComponentRef<typeof View>>(null);
  const fabRef = useRef<ComponentRef<typeof View>>(null);
  useMenuFocus(open, firstItemRef, fabRef, useIsFocused() && !covered);

  const liftStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: withTiming(-lift, { duration: reduceMotion ? 0 : 240, easing: EASE }) },
    ],
  }));
  const fabStyle = useAnimatedStyle(() => ({
    borderRadius: interpolate(progress.get(), [0, 1], [16, 28]),
  }));
  const plusStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.get() * 45}deg` }],
  }));

  const count = String(aiPhotoCount);
  // 위에서 아래 순서
  const items: { key: string; Icon: LucideIcon; label: string; run: () => void }[] = [
    { key: "preset", Icon: Search, label: t("addMethod.preset"), run: onSelectPreset },
    { key: "manual", Icon: Pencil, label: t("addMethod.manual"), run: onSelectManual },
    {
      key: "camera",
      Icon: Camera,
      label: t("addMethod.menuCamera", { count }),
      run: onSelectCamera,
    },
  ];

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {open ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          importantForAccessibility="no"
        />
      ) : null}
      <Animated.View
        className="absolute right-4 items-end gap-2"
        style={[{ bottom }, liftStyle]}
        pointerEvents="box-none"
      >
        <View
          className="items-end gap-2"
          pointerEvents={open ? "box-none" : "none"}
          importantForAccessibility={open ? "auto" : "no-hide-descendants"}
        >
          {items.map((item, i) => (
            <MenuItem
              key={item.key}
              pressableRef={i === 0 ? firstItemRef : undefined}
              Icon={item.Icon}
              label={item.label}
              onPress={item.run}
              // 아래쪽(FAB에서 가까운 것)부터 나타남
              order={items.length - 1 - i}
              progress={progress}
            />
          ))}
        </View>
        <Animated.View style={fabStyle} className="size-14 bg-brand overflow-hidden">
          <Pressable
            ref={fabRef}
            onPress={onToggle}
            accessibilityRole="button"
            accessibilityLabel={open ? t("addMethod.menuClose") : t("home.add")}
            accessibilityState={{ expanded: open }}
            android_ripple={{ color: ripple }}
            className="flex-1 items-center justify-center"
          >
            <Animated.View style={plusStyle}>
              <Plus size={24} strokeWidth={2} color={onBrand} />
            </Animated.View>
          </Pressable>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function MenuItem({
  pressableRef,
  Icon,
  label,
  onPress,
  order,
  progress,
}: {
  pressableRef?: Ref<ComponentRef<typeof View>>;
  Icon: LucideIcon;
  label: string;
  onPress: () => void;
  order: number;
  progress: SharedValue<number>;
}) {
  const { onBrandContainer, ripple } = useTokenColors();
  const style = useAnimatedStyle(() => {
    const p = interpolate(progress.get(), [order * 0.15, order * 0.15 + 0.7], [0, 1], "clamp");
    return { opacity: p, transform: [{ translateY: (1 - p) * 16 }] };
  });
  return (
    <Animated.View style={style} className="rounded-dialog bg-brand-container overflow-hidden">
      <Pressable
        ref={pressableRef}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        android_ripple={{ color: ripple }}
        className="h-14 flex-row items-center gap-2 pl-5 pr-6"
      >
        <Icon size={24} strokeWidth={1.75} color={onBrandContainer} />
        <Text
          className="type-body-strong text-on-brand-container"
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
