// 사진 촬영 뒤의 상태 표시 (Figma capture ocr-loading·ocr-failure). 카메라 화면 안(ScopedTheme dark)에 겹쳐 그림
// - 스캔 중: iOS는 가운데 작은 판(surface-sheet, panel 모서리)에 시스템 스피너 + "스캔 중...",
//   Android는 가로로 긴 M3 판(dialog 모서리, Level 3)에 민트 원형 진행 표시 + "스캔 중..."
//   5초가 넘으면 "조금 더 걸리고 있어요"를 덧붙임(live region으로 읽힘). 화면 읽기에는 사진을 전송한다는 사실을 먼저 알림
// - 글자를 읽지 못함: iOS는 iOS 26 알림(28 모서리, 44 캡슐 버튼: 다시 시도 = control-fill, 직접 입력 = brand),
//   Android는 M3 대화상자(경고 아이콘, 가운데 Headline Small 제목, 글자 버튼 brand-ink)
// RN Modal·HeroUI 포털은 카메라 화면의 어두운 테마 범위 밖에서 그려지므로 화면 안에 겹쳐 그림

import { CircleAlert } from "lucide-react-native";
import { useEffect, useRef } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  findNodeHandle,
  Platform,
  Pressable,
  Text,
  type TextInstance,
  View,
} from "react-native";
import { LEVEL_3, TextAction } from "./ConfirmDialog";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

interface ScanningHudProps {
  label: string;
  /** 화면 읽기용 문장 (전송 사실을 먼저) */
  accessibilityLabel: string;
  /** 오래 걸릴 때 덧붙이는 줄 */
  slowLabel?: string;
}

export function ScanningHud({ label, accessibilityLabel, slowLabel }: ScanningHudProps) {
  const { ink2 } = useTokenColors();

  // 나타날 때 읽어 줌 (판이 내용과 함께 새로 생겨 live region만으로는 읽히지 않을 수 있음)
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(accessibilityLabel);
  }, [accessibilityLabel]);

  if (IS_ANDROID) {
    return (
      <View
        className="w-[280px] min-h-[94px] flex-row items-center gap-4 px-6 py-5 rounded-dialog bg-surface-sheet"
        style={LEVEL_3}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={slowLabel ? `${accessibilityLabel} ${slowLabel}` : accessibilityLabel}
        accessibilityLiveRegion="polite"
      >
        <ActivityIndicator size="large" colorClassName="accent-brand" />
        <View className="flex-1">
          <Text className="type-headline text-ink">{label}</Text>
          {slowLabel ? <Text className="type-footnote text-ink-2 mt-0.5">{slowLabel}</Text> : null}
        </View>
      </View>
    );
  }
  return (
    <View
      className="min-w-[156px] max-w-[260px] items-center px-6 pt-6 pb-5 rounded-panel bg-surface-sheet"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={slowLabel ? `${accessibilityLabel} ${slowLabel}` : accessibilityLabel}
    >
      <ActivityIndicator size="large" color={ink2} />
      <Text className="type-headline text-ink mt-3 text-center">{label}</Text>
      {slowLabel ? (
        <Text className="type-footnote text-ink-2 mt-1 text-center">{slowLabel}</Text>
      ) : null}
    </View>
  );
}

interface CaptureFailureAlertProps {
  title: string;
  message: string;
  retryLabel: string;
  manualLabel: string;
  onRetry: () => void;
  onManual: () => void;
}

export function CaptureFailureAlert({
  title,
  message,
  retryLabel,
  manualLabel,
  onRetry,
  onManual,
}: CaptureFailureAlertProps) {
  const { ink } = useTokenColors();
  const titleRef = useRef<TextInstance>(null);

  // 나타나면 화면 읽기 초점을 제목으로 옮김 (Modal이 아니라 OS가 옮겨 주지 않음)
  useEffect(() => {
    const node = findNodeHandle(titleRef.current);
    if (node) {
      const id = setTimeout(() => AccessibilityInfo.setAccessibilityFocus(node), 100);
      return () => clearTimeout(id);
    }
  }, []);

  if (IS_ANDROID) {
    return (
      <View
        className="w-[312px] max-w-full p-6 rounded-dialog bg-surface-sheet"
        style={LEVEL_3}
        accessibilityViewIsModal
      >
        <View className="items-center" importantForAccessibility="no-hide-descendants">
          <CircleAlert size={24} strokeWidth={2} color={ink} />
        </View>
        <Text
          ref={titleRef}
          className="type-headline-small text-ink text-center mt-4"
          accessibilityRole="header"
        >
          {title}
        </Text>
        <Text className="type-body text-ink-2 mt-4">{message}</Text>
        <View className="flex-row justify-end gap-2 mt-6 -mr-3">
          <TextAction label={retryLabel} tone="text-brand-ink" onPress={onRetry} />
          <TextAction label={manualLabel} tone="text-brand-ink" onPress={onManual} />
        </View>
      </View>
    );
  }

  return (
    <View
      className="w-[300px] max-w-full px-4 pt-[22px] pb-4 rounded-dialog bg-surface-sheet"
      accessibilityViewIsModal
    >
      <Text
        ref={titleRef}
        className="type-headline text-ink text-center"
        accessibilityRole="header"
      >
        {title}
      </Text>
      <Text className="type-callout text-ink-2 text-center mt-1.5">{message}</Text>
      <View className="flex-row gap-2 mt-4">
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel={retryLabel}
          className="flex-1 h-11 rounded-full bg-control-fill items-center justify-center active:opacity-70"
        >
          <Text className="type-body-17 text-ink">{retryLabel}</Text>
        </Pressable>
        <Pressable
          onPress={onManual}
          accessibilityRole="button"
          accessibilityLabel={manualLabel}
          className="flex-1 h-11 rounded-full bg-brand items-center justify-center active:opacity-80"
        >
          <Text className="type-headline text-on-brand">{manualLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}
