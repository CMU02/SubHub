// 사진 촬영 화면의 틀 (Figma capture camera). 카메라 틀은 라이트·다크 모두 어두운 바탕이라 화면에서 ScopedTheme dark로 감쌈
// - 위 막대: 닫기(✕)·카메라 전환 44 원(surface-2) → 안내 제목(Headline ink) → 부제(Footnote ink-2)
// - 가운데: 카메라 미리보기 + 3:4 맞춤 틀(네 모서리 꺾쇠, 3px ink, 모서리 12)
// - 아래 막대: 전송 안내(Footnote ink-2, "사진은 글자 인식을 위해서만 전송되고…") → 왼쪽 사진 보관함 버튼, 가운데 80 셔터
// 위·아래 막대는 미리보기와 겹치지 않는 불투명 바탕이라 밝은 영수증 위에서도 글자가 읽힘

import * as Haptics from "expo-haptics";
import { Images, SwitchCamera, X } from "lucide-react-native";
import type { ReactNode } from "react";
import { Platform, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

function RoundButton({
  label,
  onPress,
  disabled,
  children,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      android_ripple={{ color: "#FFFFFF29", borderless: true, radius: 22 }}
      className="size-11 rounded-full bg-surface-2 items-center justify-center ios:active:opacity-70"
    >
      {children}
    </Pressable>
  );
}

interface CameraTopBarProps {
  title: string;
  subtitle: string;
  closeLabel: string;
  flipLabel: string;
  onClose: () => void;
  onFlip?: () => void;
  disabled?: boolean;
}

export function CameraTopBar({
  title,
  subtitle,
  closeLabel,
  flipLabel,
  onClose,
  onFlip,
  disabled,
}: CameraTopBarProps) {
  const insets = useSafeAreaInsets();
  const { ink } = useTokenColors();
  return (
    <View className="bg-background px-4 pb-4" style={{ paddingTop: insets.top + 8 }}>
      <View className="flex-row items-center justify-between">
        <RoundButton label={closeLabel} onPress={onClose}>
          <X size={22} strokeWidth={2} color={ink} />
        </RoundButton>
        {onFlip ? (
          <RoundButton label={flipLabel} onPress={onFlip} disabled={disabled}>
            <SwitchCamera size={22} strokeWidth={1.75} color={ink} />
          </RoundButton>
        ) : null}
      </View>
      <Text className="type-headline text-ink text-center mt-2.5" accessibilityRole="header">
        {title}
      </Text>
      <Text className="type-footnote text-ink-2 text-center mt-1">{subtitle}</Text>
    </View>
  );
}

// 맞춤 틀: 3:4, 화면 폭에서 좌우 48을 빼고 미리보기 높이 안에 들어오게
const ARM = 40;
const STROKE = 3;
const RADIUS = 12;

/** 미리보기 위의 맞춤 틀. 미리보기 크기를 받아 가운데에 그림 */
export function Viewfinder({ width, height }: { width: number; height: number }) {
  const frameW = Math.max(0, Math.min(width - 96, (height - 64) * 0.75));
  const frameH = (frameW * 4) / 3;
  const corner = "absolute border-ink";
  const size = { width: ARM, height: ARM };
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      className="absolute"
      style={{
        left: (width - frameW) / 2,
        top: (height - frameH) / 2,
        width: frameW,
        height: frameH,
      }}
    >
      <View
        className={`${corner} left-0 top-0`}
        style={{
          ...size,
          borderTopWidth: STROKE,
          borderLeftWidth: STROKE,
          borderTopLeftRadius: RADIUS,
        }}
      />
      <View
        className={`${corner} right-0 top-0`}
        style={{
          ...size,
          borderTopWidth: STROKE,
          borderRightWidth: STROKE,
          borderTopRightRadius: RADIUS,
        }}
      />
      <View
        className={`${corner} left-0 bottom-0`}
        style={{
          ...size,
          borderBottomWidth: STROKE,
          borderLeftWidth: STROKE,
          borderBottomLeftRadius: RADIUS,
        }}
      />
      <View
        className={`${corner} right-0 bottom-0`}
        style={{
          ...size,
          borderBottomWidth: STROKE,
          borderRightWidth: STROKE,
          borderBottomRightRadius: RADIUS,
        }}
      />
    </View>
  );
}

interface CameraBottomBarProps {
  note: string;
  shutterLabel: string;
  shutterHint: string;
  galleryLabel: string;
  galleryHint: string;
  onShutter: () => void;
  onGallery: () => void;
  disabled?: boolean;
}

export function CameraBottomBar({
  note,
  shutterLabel,
  shutterHint,
  galleryLabel,
  galleryHint,
  onShutter,
  onGallery,
  disabled,
}: CameraBottomBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { ink } = useTokenColors();
  // 사진 보관함 버튼: iOS 52 (왼쪽 40), Android 56 (왼쪽 38)
  const gallerySize = IS_ANDROID ? 56 : 52;
  const galleryLeft = IS_ANDROID ? 38 : 40;
  // 셔터 중심은 화면 가운데
  const shutterLeft = width / 2 - 40;

  const shoot = () => {
    if (!IS_ANDROID) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onShutter();
  };

  return (
    <View
      className="bg-background items-center pt-3.5"
      style={{ paddingBottom: insets.bottom + (IS_ANDROID ? 16 : 9) }}
    >
      <Text className="type-footnote text-ink-2 text-center px-6">{note}</Text>
      <View className="w-full h-20 mt-3.5">
        <Pressable
          onPress={onGallery}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={galleryLabel}
          accessibilityHint={galleryHint}
          accessibilityState={{ disabled: !!disabled }}
          android_ripple={{ color: "#FFFFFF29", borderless: false }}
          className="absolute rounded-panel bg-surface-2 items-center justify-center overflow-hidden ios:active:opacity-70"
          style={{
            left: galleryLeft,
            top: 40 - gallerySize / 2,
            width: gallerySize,
            height: gallerySize,
          }}
        >
          <Images size={24} strokeWidth={1.75} color={ink} />
        </Pressable>
        {/* 셔터: 4px 링 + 5 틈 + 62 원판 */}
        <Pressable
          onPress={shoot}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={shutterLabel}
          accessibilityHint={shutterHint}
          accessibilityState={{ disabled: !!disabled }}
          className="absolute top-0 size-20 rounded-full border-4 border-ink items-center justify-center active:opacity-80"
          style={{ left: shutterLeft }}
        >
          <View className="size-[62px] rounded-full bg-ink" />
        </Pressable>
      </View>
    </View>
  );
}
