// 홈에서 구독을 꾹 누르면 뜨는 메뉴 (DESIGN.md "Icon Grid" → Press menu)
// 뒤가 어두워지고 누른 아이콘(또는 펼친 카드)이 살짝 떠오르며, 바로 아래(모자라면 위)에 행동이 나옴
// - iOS: surface-sheet 메뉴 + 주변 그림자, 글자 뒤 아이콘 / Android: surface-2 M3 메뉴, 글자 앞 아이콘
// - 고른 행동은 메뉴가 완전히 닫힌 뒤에 함 (iOS는 모달이 닫히는 중에 다른 모달·액션 시트를 띄우면 무시함)
import type { LucideIcon } from "lucide-react-native";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { EASE, MOTION } from "../constants/motion";
import { MENU_FONT_SCALE, menuPlace, menuWidth, type Rect } from "../domain/homeGrid";
import { useReduceMotion } from "../hooks/useReduceMotion";
import { useTranslation } from "../hooks/useTranslation";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";
const ITEM = IS_ANDROID ? 48 : 44;
const PAD = IS_ANDROID ? 8 : 6;
// SelectMenu와 같은 그림자 (DESIGN.md Shadow Vocabulary)
const SHADOW = IS_ANDROID
  ? { boxShadow: "0 1px 2px rgba(0,0,0,0.30), 0 2px 6px 2px rgba(0,0,0,0.15)" }
  : { boxShadow: "0 8px 24px rgba(15,23,42,0.10)" };

export interface MenuAction {
  key: string;
  label: string;
  Icon: LucideIcon;
  destructive?: boolean;
  onPress: () => void;
}

export interface MenuContent {
  /** 창 안에서 누른 것의 자리 */
  rect: Rect;
  /** 구독 이름. 메뉴 전체의 이름으로 읽음 */
  title: string;
  /** 떠오른 모습으로 다시 그릴 것 */
  lifted: ReactNode;
  actions: MenuAction[];
}

interface TileMenuProps {
  /** null이면 닫힘 */
  content: MenuContent | null;
  onClose: () => void;
}

export default function TileMenu({ content, onClose }: TileMenuProps) {
  const { t } = useTranslation();
  const { ink, danger, ripple } = useTokenColors();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const visible = content != null;
  // 닫히는 동안에도 내용이 남아 있게 함
  const [shown, setShown] = useState(content);
  if (content && content !== shown) setShown(content);
  const [mounted, setMounted] = useState(false);
  if (visible && !mounted) setMounted(true);

  const chosen = useRef<MenuAction | null>(null);
  const runChosen = () => {
    const action = chosen.current;
    chosen.current = null;
    action?.onPress();
  };
  // Android Modal은 onDismiss가 없으므로 사라진 뒤 여기서. iOS는 Modal onDismiss에서
  const wasMounted = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 사라지는 순간에만. runChosen은 ref만 읽음
  useEffect(() => {
    if (mounted) wasMounted.current = true;
    else if (wasMounted.current) {
      wasMounted.current = false;
      if (IS_ANDROID) runChosen();
    }
  }, [mounted]);

  const progress = useSharedValue(0);
  useEffect(() => {
    const duration = reduceMotion ? 0 : visible ? MOTION.tab : MOTION.press;
    progress.set(
      withTiming(visible ? 1 : 0, { duration, easing: EASE }, (finished) => {
        if (finished && !visible) scheduleOnRN(setMounted, false);
      }),
    );
  }, [visible, reduceMotion, progress]);

  const scrim = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const lift = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(progress.get(), [0, 1], [1, 1.06]) }],
  }));
  const menu = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: interpolate(progress.get(), [0, 1], [0.8, 1]) }],
  }));

  if (!shown) return null;
  const { rect, title, lifted, actions } = shown;
  const boxWidth = menuWidth({ fontScale, screenWidth: width });
  const place = menuPlace({
    anchor: rect,
    menu: { width: boxWidth, height: actions.length * ITEM + PAD * 2 },
    screen: { width, height },
    top: insets.top,
    bottom: Math.max(insets.bottom, 16),
  });
  const originX = Math.max(0, Math.min(rect.x + rect.width / 2 - place.x, boxWidth));

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={onClose}
      onDismiss={IS_ANDROID ? undefined : runChosen}
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={["portrait", "landscape"]}
    >
      <View
        className="flex-1"
        accessibilityViewIsModal
        // VoiceOver 닫기 제스처(두 손가락 Z)
        onAccessibilityEscape={onClose}
      >
        <Animated.View className="absolute inset-0 bg-scrim" style={scrim}>
          <Pressable
            className="flex-1"
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
          />
        </Animated.View>
        <Animated.View
          className="absolute"
          style={[{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }, lift]}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          {lifted}
        </Animated.View>
        <Animated.View
          className={`absolute overflow-hidden ${IS_ANDROID ? "rounded-chip bg-surface-2" : "rounded-panel bg-surface-sheet"}`}
          style={[
            {
              left: place.x,
              top: place.y,
              width: boxWidth,
              paddingVertical: PAD,
              transformOrigin: `${originX}px ${place.above ? "100%" : "0%"}`,
            },
            SHADOW,
            menu,
          ]}
          accessibilityRole="menu"
          accessibilityLabel={title}
        >
          {actions.map((action) => (
            <Pressable
              key={action.key}
              onPress={() => {
                chosen.current = action;
                onClose();
              }}
              accessibilityRole="menuitem"
              accessibilityLabel={action.label}
              android_ripple={{ color: ripple }}
              style={{ height: ITEM }}
              className={`items-center px-4 gap-3 ${IS_ANDROID ? "flex-row" : "flex-row-reverse active:bg-ink/10"}`}
            >
              <action.Icon size={20} color={action.destructive ? danger : ink} />
              <Text
                className={`flex-1 ${IS_ANDROID ? "type-body" : "type-body-17"} ${action.destructive ? "text-danger" : "text-ink"}`}
                numberOfLines={1}
                maxFontSizeMultiplier={MENU_FONT_SCALE}
              >
                {action.label}
              </Text>
            </Pressable>
          ))}
        </Animated.View>
      </View>
    </Modal>
  );
}
