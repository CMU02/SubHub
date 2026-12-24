// 아래에서 올라오는 시트 (DESIGN.md Overlays → Sheet iOS / BottomSheet Android)
// - iOS: 위 모서리 38, sheet-grouped(묶음 행을 담을 때) 또는 surface-sheet 바탕. 머리는 가운데 제목 + 오른쪽 닫기 원(surface-2)
// - Android: 위 모서리 28, surface-sheet, 32×4 끌개(ink-3 40%), M3 Level 3 그림자. 머리는 끌개 + 왼쪽 제목
// - 뒤는 scrim 토큰. 바깥을 누르거나 아래로 끌어 내리면(또는 Android 뒤로 키) 닫힘
// - 안에 SheetScrollView가 있으면, 키보드가 올라와 내용이 남은 높이를 넘을 때 시트가 화면 위(안전 영역 아래)까지만
//   커지고 SheetScrollView 부분만 줄어들어 스크롤됨 (없으면 줄지 않고 위쪽이 화면 밖으로 밀려남)
// HeroUI BottomSheet는 네이티브 모듈(TrueSheet)이 있어야 해서 RN Modal + Reanimated + Gesture Handler로 그림

import { X } from "lucide-react-native";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  KeyboardAvoidingView,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewProps,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { useReduceMotion } from "../hooks/useReduceMotion";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

// M3 Level 3 (DESIGN.md Shadow Vocabulary). Android 바텀 시트에만 씀
const LEVEL_3 = { boxShadow: "0 1px 3px rgba(0,0,0,0.30), 0 4px 8px 3px rgba(0,0,0,0.15)" };

// 플랫폼 시트처럼 빠르게 올라와 부드럽게 멈춤. 닫을 때는 조금 더 빨리
const OPEN = { duration: 320, easing: Easing.bezier(0.2, 0.9, 0.25, 1) };
const CLOSE = { duration: 220, easing: Easing.bezier(0.4, 0, 1, 1) };

// 시트 안 스크롤 목록과 시트 끌기 제스처를 잇는 값 (SheetScrollView가 씀)
interface SheetScrollContextValue {
  gesture: ReturnType<typeof Gesture.Native>;
  /** 목록이 내려간 정도. 0보다 크면 시트를 끌지 않고 목록이 먼저 올라감 */
  scrollY: SharedValue<number>;
  /** SheetScrollView가 있다고 알림. 돌려준 함수로 해제 */
  register: () => () => void;
}
const SheetScrollContext = createContext<SheetScrollContextValue | null>(null);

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
  const reduceMotion = useReduceMotion();
  // 닫는 동작이 끝날 때까지 Modal을 남겨 둠
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  const sheetHeight = useSharedValue(windowHeight);
  // 안의 SheetScrollView가 내려가 있는 정도, 목록이 맨 위에 닿았을 때의 끌기 위치
  const scrollY = useSharedValue(0);
  const dragFrom = useSharedValue(0);
  // 손가락이 SheetScrollView 안에서 눌렸는지. 목록 밖(머리·끌개·버튼)에서 끌면 목록 위치와 상관없이 시트를 끎
  const touchInScroll = useSharedValue(false);
  const scrollGesture = useMemo(
    () =>
      Gesture.Native()
        .onBegin(() => {
          touchInScroll.set(true);
        })
        .onFinalize(() => {
          touchInScroll.set(false);
        }),
    [touchInScroll],
  );
  // SheetScrollView가 있을 때만 시트가 줄어듦. 없으면 지금처럼 내용 높이 그대로 (줄면 내용이 아래로 넘쳐 가려짐)
  const [scrollAreas, setScrollAreas] = useState(0);
  const register = useCallback(() => {
    setScrollAreas((n) => n + 1);
    return () => setScrollAreas((n) => n - 1);
  }, []);
  const scrollContext = useMemo(
    () => ({ gesture: scrollGesture, scrollY, register }),
    [scrollGesture, scrollY, register],
  );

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
      scrollY.set(0);
      progress.set(withTiming(1, reduceMotion ? { duration: 0 } : OPEN));
    } else {
      progress.set(
        withTiming(0, reduceMotion ? { duration: 0 } : CLOSE, (finished) => {
          if (finished) scheduleOnRN(setMounted, false);
        }),
      );
    }
  }, [visible, reduceMotion, progress, drag, scrollY]);

  const requestClose = () => {
    if (dismissible) onClose();
  };

  // 아래로만 끌림. 높이의 30%를 넘기거나 빠르게 내리면 닫음.
  // 닫을 수 없을 때(dismissible false)는 제자리로 돌려 놓음 (부모가 onClose를 무시하면 끌린 자리에 멈추지 않게)
  // 안의 SheetScrollView와 함께 움직임: 목록 안에서 끌 때 목록이 내려가 있으면 목록이 먼저 올라가고,
  // 맨 위에 닿은 뒤부터 시트가 끌림. 목록 밖에서 끌면 늘 시트가 끌림
  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .failOffsetX([-24, 24])
    .simultaneousWithExternalGesture(scrollGesture)
    .onBegin(() => {
      dragFrom.set(0);
    })
    .onUpdate((e) => {
      if (touchInScroll.get() && scrollY.get() > 0) {
        dragFrom.set(e.translationY);
        return;
      }
      drag.set(Math.max(0, e.translationY - dragFrom.get()));
    })
    .onEnd((e) => {
      const dragged = drag.get();
      if (
        dismissible &&
        (dragged > sheetHeight.get() * 0.3 || (dragged > 0 && e.velocityY > 900))
      ) {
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
          // 시트는 상태 표시줄 아래까지만 커짐 (넘치면 줄어들고 SheetScrollView가 스크롤됨)
          style={{ paddingTop: insets.top + 8 }}
        >
          <GestureDetector gesture={pan}>
            <Animated.View
              // 줄어들 때 아래부터 쌓음: 스크롤 부분이 0까지 줄어도 넘치는 쪽이 아래(키보드 밑 버튼)가 아니라 위가 되게
              className={`${shape} overflow-visible ${scrollAreas > 0 ? "shrink justify-end" : ""}`}
              style={[
                sheetStyle,
                IS_ANDROID ? LEVEL_3 : null,
                { paddingBottom: Math.max(insets.bottom, 16) },
              ]}
              onLayout={(e) => sheetHeight.set(e.nativeEvent.layout.height)}
              accessibilityViewIsModal
              // VoiceOver 닫기 제스처(두 손가락 Z)
              onAccessibilityEscape={requestClose}
              accessibilityLabel={accessibilityLabel}
            >
              {IS_ANDROID ? (
                // M3 끌개: 32×4, ink-3 40%, 위 22
                <View className="items-center pt-[22px] pb-1" importantForAccessibility="no">
                  <View className="w-8 h-1 rounded-full bg-ink-3/40" />
                </View>
              ) : null}
              <SheetScrollContext.Provider value={scrollContext}>
                {children}
              </SheetScrollContext.Provider>
            </Animated.View>
          </GestureDetector>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

/**
 * 시트 안에서 줄어들 수 있는 부분. 내용이 들어가면 그대로 보이고, 키보드 등으로 남은 높이를 넘으면 이 부분만 스크롤됨
 * - 끌어 내리기는 목록이 맨 위일 때만 시트를 끎 (목록을 되돌려 올리는 동작과 겹치지 않게)
 * - 키보드가 떠 있어도 안의 행은 한 번에 눌림 (keyboardShouldPersistTaps), 목록을 끌면 키보드가 내려감
 */
export function SheetScrollView({ onScroll, ...props }: ScrollViewProps) {
  const ctx = useContext(SheetScrollContext);
  useEffect(() => ctx?.register(), [ctx]);
  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    ctx?.scrollY.set(e.nativeEvent.contentOffset.y);
    onScroll?.(e);
  };
  const view = (
    <ScrollView
      className="grow-0"
      bounces={false}
      overScrollMode="never"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      scrollEventThrottle={16}
      {...props}
      onScroll={handleScroll}
    />
  );
  return ctx ? <GestureDetector gesture={ctx.gesture}>{view}</GestureDetector> : view;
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
