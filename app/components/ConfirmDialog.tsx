// 확인 대화상자 (DESIGN.md Overlays → Dialog Android / Alert iOS)
// - Android M3 basic dialog: surface-sheet, 28 모서리, 24 안쪽 여백, Headline Small 제목, Body ink-2 내용,
//   오른쪽 아래 글자 버튼: 취소(brand-ink) · 확인(위험하면 danger). M3 Level 3 그림자, scrim 바탕
// - iOS 26 alert: 300 폭, 28 모서리, 가운데 Headline 제목 + Callout ink-2 내용,
//   44 캡슐 버튼 두 개(control-fill). 취소는 ink, 확인은 위험하면 danger 라벨. 그림자 없음 (Flat Color Rule)
//   (설정 "모든 데이터 삭제". 구독 상세 삭제는 Figma대로 iOS 액션 시트를 씀)

import { Dialog } from "heroui-native";
import { Platform, Pressable, Text, View } from "react-native";
import { useTokenColors } from "./useTokenColors";

// M3 Level 3 (DESIGN.md Shadow Vocabulary). Android 대화상자에만 씀
export const LEVEL_3 = { boxShadow: "0 1px 3px rgba(0,0,0,0.30), 0 4px 8px 3px rgba(0,0,0,0.15)" };

interface ConfirmDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
}

/** M3 글자 버튼 (대화상자 아래 행동). 다른 대화상자에서도 씀 */
export function TextAction({
  label,
  tone,
  onPress,
}: {
  label: string;
  tone: string;
  onPress: () => void;
}) {
  const { ripple } = useTokenColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      android_ripple={{ color: ripple, borderless: false }}
      className="h-10 min-w-12 px-3 rounded-circle items-center justify-center overflow-hidden"
    >
      <Text className={`type-body-strong ${tone}`}>{label}</Text>
    </Pressable>
  );
}

/** iOS 26 alert 캡슐 버튼 (control-fill, Body 17) */
function AlertAction({
  label,
  tone,
  onPress,
}: {
  label: string;
  tone: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="flex-1 h-11 px-3 rounded-full bg-control-fill items-center justify-center active:opacity-70"
    >
      <Text className={`type-body-17 ${tone}`} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  message,
  cancelLabel,
  confirmLabel,
  destructive = false,
  onConfirm,
}: ConfirmDialogProps) {
  const confirmTone = destructive ? "text-danger" : "text-brand-ink";
  if (Platform.OS === "ios") {
    return (
      <Dialog isOpen={isOpen} onOpenChange={onOpenChange}>
        <Dialog.Portal unstable_accessibilityContainerViewIsModal>
          <Dialog.Overlay className="bg-scrim" />
          <Dialog.Content
            isSwipeable={false}
            className="self-center w-[300px] max-w-full px-4 pt-[22px] pb-4 rounded-dialog bg-surface-sheet"
          >
            {/* 한글은 어절 단위로 줄을 바꿈 ("삭제되 / 며"처럼 끊기지 않게) */}
            <Dialog.Title
              className="type-headline text-ink text-center"
              lineBreakStrategyIOS="hangul-word"
            >
              {title}
            </Dialog.Title>
            <Dialog.Description
              className="type-callout text-ink-2 text-center mt-1.5"
              lineBreakStrategyIOS="hangul-word"
            >
              {message}
            </Dialog.Description>
            <View className="flex-row gap-2 mt-4">
              <AlertAction
                label={cancelLabel}
                tone="text-ink"
                onPress={() => onOpenChange(false)}
              />
              <AlertAction
                label={confirmLabel}
                tone={destructive ? "text-danger" : "text-ink"}
                onPress={onConfirm}
              />
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    );
  }
  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-scrim" />
        <Dialog.Content
          isSwipeable={false}
          className="mx-[30px] p-6 rounded-dialog bg-surface-sheet"
          style={LEVEL_3}
        >
          <Dialog.Title className="type-headline-small text-ink">{title}</Dialog.Title>
          <Dialog.Description className="type-body text-ink-2 mt-4">{message}</Dialog.Description>
          <View className="flex-row justify-end gap-2 mt-6 -mr-3">
            <TextAction
              label={cancelLabel}
              tone="text-brand-ink"
              onPress={() => onOpenChange(false)}
            />
            <TextAction label={confirmLabel} tone={confirmTone} onPress={onConfirm} />
          </View>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}
