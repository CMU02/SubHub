// Android M3 basic dialog (DESIGN.md Overlays → Dialog Android)
// surface-sheet, 28 모서리, 24 안쪽 여백, Headline Small 제목, Body ink-2 내용,
// 오른쪽 아래 글자 버튼: 취소(brand-ink) · 확인(위험하면 danger). M3 Level 3 그림자, scrim 바탕
// iOS는 이 대신 OS 액션 시트를 씀 (subDetail.logic)
import { Pressable, Text, View } from "react-native";
import { Dialog } from "heroui-native";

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
export function TextAction({ label, tone, onPress }: { label: string; tone: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      android_ripple={{ color: "#0F172A1F", borderless: false }}
      className="h-10 min-w-12 px-3 rounded-circle items-center justify-center overflow-hidden"
    >
      <Text className={`type-body-strong ${tone}`}>{label}</Text>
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
            <TextAction label={cancelLabel} tone="text-brand-ink" onPress={() => onOpenChange(false)} />
            <TextAction
              label={confirmLabel}
              tone={destructive ? "text-danger" : "text-brand-ink"}
              onPress={onConfirm}
            />
          </View>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}
