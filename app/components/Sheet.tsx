// 아래에서 올라오는 시트 (DESIGN.md Overlays → Sheet iOS / BottomSheet Android)
// - iOS: 위 모서리 38, sheet-grouped(묶음 행을 담을 때) 또는 surface-sheet 바탕. 머리는 가운데 제목 + 오른쪽 닫기 원(surface-2)
// - Android: 위 모서리 28, surface-sheet, 32×4 끌개(ink-3 40%), M3 Level 3 그림자. 머리는 끌개 + 왼쪽 제목
// - 뒤는 scrim 토큰. 바깥을 누르거나 아래로 끌어 내리면(또는 Android 뒤로 키) 닫힘
// HeroUI BottomSheet는 네이티브 모듈(TrueSheet)이 있어야 해서 RN Modal + Reanimated + Gesture Handler로 그림

import { X } from "lucide-react-native";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

// M3 Level 3 (DESIGN.md Shadow Vocabulary). Android 바텀 시트에만 씀
const LEVEL_3 = { boxShadow: "0 1px 3px rgba(0,0,0,0.30), 0 4px 8px 3px rgba(0,0,0,0.15)" };

// 플랫폼 시트처럼 빠르게 올라와 부드럽게 멈춤. 닫을 때는 조금 더 빨리
const OPEN = { duration: 320, easing: Easing.bezier(0.2, 0.9, 0.25, 1) };
const CLOSE = { duration: 220, easing: Easing.bezier(0.4, 0, 1, 1) };

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /** iOS 바탕: grouped = sheet-grouped(묶음 행용), plain = surface-sheet. Android는 늘 surface-sheet */
  ground?: "grouped" | "plain";
  /** Android 바탕. 기본은 surface-sheet. 안에 surface 카드를 담으면 grouped(sheet-grouped)로 카드가 보이게 함 */
  androidGround?: "grouped" | "plain";
  /** 시트 전체를 읽을 때의 이름 (보통 제목) */
  accessibilityLabel?: string;
  /**
   * 시트가 화면에서 완전히 내려간 뒤. 시트를 닫으면서 다른 모달·화면을 띄울 때는 여기서 띄움
   * (iOS는 모달이 내려가는 중에 다른 모달을 띄우면 OS가 무시함)
   */
  onClosed?: () => void;
  /**
   * false면 바깥 누르기·끌어 내리기·Android 뒤로 키로 닫지 않음 (저장 중처럼 닫으면 안 될 때).
   * 끌어 내린 시트는 기준을 넘어도 제자리로 돌아옴. 기본은 true
   */
  dismissible?: boolean;
}

export default function Sheet({
  visible,
  onClose,
  children,
  ground = "grouped",
  androidGround = "plain",
  accessibilityLabel,
  onClosed,
  dismissible = true,
}: SheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  // 닫는 동작이 끝날 때까지 Modal을 남겨 둠
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  const sheetHeight = useSharedValue(windowHeight);

  // Android Modal은 onDismiss가 없으므로 내려간 뒤(마운트 해제) 알림. iOS는 Modal onDismiss로 알림
  const wasMounted = useRef(false);
  useEffect(() => {
    if (mounted) {
      wasMounted.current = true;
    } else if (wasMounted.current) {
      wasMounted.current = false;
      if (IS_ANDROID) onClosed?.();
    }
  }, [mounted, onClosed]);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      drag.set(0);
      progress.set(withTiming(1, reduceMotion ? { duration: 0 } : OPEN));
    } else {
      progress.set(
        withTiming(0, reduceMotion ? { duration: 0 } : CLOSE, (finished) => {
          if (finished) scheduleOnRN(setMounted, false);
        }),
      );
    }
  }, [visible, reduceMotion, progress, drag]);

  const requestClose = () => {
    if (dismissible) onClose();
  };

  // 아래로만 끌림. 높이의 30%를 넘기거나 빠르게 내리면 닫음.
  // 닫을 수 없을 때(dismissible false)는 제자리로 돌려 놓음 (부모가 onClose를 무시하면 끌린 자리에 멈추지 않게)
  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .failOffsetX([-24, 24])
    .onUpdate((e) => {
      drag.set(Math.max(0, e.translationY));
    })
    .onEnd((e) => {
      if (dismissible && (e.translationY > sheetHeight.get() * 0.3 || e.velocityY > 900)) {
        scheduleOnRN(onClose);
      } else {
        drag.set(withSpring(0, { damping: 30, stiffness: 300 }));
      }
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * sheetHeight.get() + drag.get() }],
  }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  const shape = IS_ANDROID
    ? `rounded-t-dialog ${androidGround === "grouped" ? "bg-sheet-grouped" : "bg-surface-sheet"}`
    : `rounded-t-sheet ${ground === "grouped" ? "bg-sheet-grouped" : "bg-surface-sheet"}`;

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={requestClose}
      onDismiss={IS_ANDROID ? undefined : onClosed}
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={["portrait", "landscape"]}
    >
      {/* Android Modal은 자기 창이라 제스처 뿌리를 따로 둠 */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View className="absolute inset-0 bg-scrim" style={scrimStyle}>
          <Pressable
            className="flex-1"
            onPress={requestClose}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            importantForAccessibility="no"
            accessibilityElementsHidden
          />
        </Animated.View>
        {/* 입력 칸에 키보드가 올라오면 시트를 키보드 위로 올림.
            Android Modal도 화면 끝까지 그리므로(statusBarTranslucent·navigationBarTranslucent) 창이 줄지 않아 padding으로 비움 */}
        <KeyboardAvoidingView
          className="flex-1 justify-end"
          behavior="padding"
          pointerEvents="box-none"
        >
          <GestureDetector gesture={pan}>
            <Animated.View
              className={`${shape} overflow-visible`}
              style={[
                sheetStyle,
                IS_ANDROID ? LEVEL_3 : null,
                { paddingBottom: Math.max(insets.bottom, 16) },
              ]}
              onLayout={(e) => sheetHeight.set(e.nativeEvent.layout.height)}
              accessibilityViewIsModal
              accessibilityLabel={accessibilityLabel}
            >
              {IS_ANDROID ? (
                // M3 끌개: 32×4, ink-3 40%, 위 22
                <View className="items-center pt-[22px] pb-1" importantForAccessibility="no">
                  <View className="w-8 h-1 rounded-full bg-ink-3/40" />
                </View>
              ) : null}
              {children}
            </Animated.View>
          </GestureDetector>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** 시트 머리: iOS는 가운데 제목 + 오른쪽 닫기 원, Android는 왼쪽 제목만(끌개는 Sheet가 그림) */
export function SheetHeader({
  title,
  onClose,
  closeLabel,
}: {
  title: string;
  onClose: () => void;
  closeLabel: string;
}) {
  const { ink2 } = useTokenColors();
  if (IS_ANDROID) {
    return (
      <View className="px-6 pt-4 pb-3">
        <Text className="type-headline text-ink" accessibilityRole="header">
          {title}
        </Text>
      </View>
    );
  }
  return (
    <View className="h-[72px] flex-row items-center justify-center px-4">
      <Text className="type-headline text-ink" accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        hitSlop={4}
        className="absolute right-4 size-11 rounded-full bg-surface-2 items-center justify-center active:opacity-70"
      >
        <X size={20} strokeWidth={2.25} color={ink2} />
      </Pressable>
    </View>
  );
}
