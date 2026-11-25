// 닉네임 바꾸기 (Figma settings-nickname)
// - iOS: 시트(sheet-grouped 바탕, 38 모서리). 위에 끌개(ink-3), 내비게이션 바(취소 유리 알약 · 가운데 제목 · 저장 민트 알약),
//   그 아래 surface 칸에 입력(Body 17) + 지우기(circle-x ink-3), 오른쪽 아래 "3/20"(Footnote ink-3)
// - Android: M3 대화상자(28 모서리, Level 3). Headline Small 제목, 외곽선 입력(라벨 "닉네임", 끝 지우기),
//   아래 "3/20"(Caption ink-2), 오른쪽 아래 글자 버튼 취소·저장(brand-ink). 키보드가 올라오면 위로 비킴
// 입력은 열 때의 닉네임으로 시작하고, 저장할 때 앞뒤 공백을 지움

import { Dialog } from "heroui-native";
import { CircleX } from "lucide-react-native";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { LEVEL_3, TextAction } from "./ConfirmDialog";
import NavBar from "./NavBar";
import { OutlinedTextField } from "./OutlinedField";
import Sheet from "./Sheet";
import { useTokenColors } from "./useTokenColors";

export const NICKNAME_MAX_LENGTH = 20;

interface NicknameEditorProps {
  visible: boolean;
  /** 열 때 입력 칸에 채울 지금 닉네임 */
  initialValue: string;
  onCancel: () => void;
  onSave: (nickname: string) => void;
  labels: {
    title: string;
    placeholder: string;
    cancel: string;
    save: string;
    clear: string;
    /** "20자까지 입력할 수 있어요" (화면 읽기 힌트) */
    hint: string;
  };
}

function ClearButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { ink3 } = useTokenColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={10}
      className="size-8 items-center justify-center active:opacity-60"
    >
      <CircleX size={20} strokeWidth={2} color={ink3} />
    </Pressable>
  );
}

export default function NicknameEditor({
  visible,
  initialValue,
  onCancel,
  onSave,
  labels,
}: NicknameEditorProps) {
  const [value, setValue] = useState(initialValue);

  // 열 때마다 지금 닉네임으로 다시 채움
  useEffect(() => {
    if (visible) setValue(initialValue);
  }, [visible, initialValue]);

  const save = () => onSave(value.trim());
  const counter = `${value.length}/${NICKNAME_MAX_LENGTH}`;
  const clear = value ? <ClearButton label={labels.clear} onPress={() => setValue("")} /> : null;

  if (Platform.OS === "android") {
    return (
      <Dialog isOpen={visible} onOpenChange={(open) => (open ? null : onCancel())}>
        <Dialog.Portal>
          <Dialog.Overlay className="bg-scrim" />
          <KeyboardAvoidingView
            behavior="padding"
            className="flex-1 justify-center"
            pointerEvents="box-none"
          >
            <Dialog.Content
              isSwipeable={false}
              className="mx-[30px] p-6 rounded-dialog bg-surface-sheet"
              style={LEVEL_3}
            >
              <Dialog.Title className="type-headline-small text-ink">{labels.title}</Dialog.Title>
              <View className="mt-4">
                <OutlinedTextField
                  label={labels.title}
                  value={value}
                  onChangeText={setValue}
                  placeholder={labels.placeholder}
                  maxLength={NICKNAME_MAX_LENGTH}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={save}
                  ground="surface-sheet"
                  containerClassName=""
                  trailing={clear}
                  supporting={
                    <Text
                      className="type-caption text-ink-2 px-4 mt-1"
                      importantForAccessibility="no"
                    >
                      {counter}
                    </Text>
                  }
                />
              </View>
              <View className="flex-row justify-end gap-2 mt-6 -mr-3">
                <TextAction label={labels.cancel} tone="text-brand-ink" onPress={onCancel} />
                <TextAction label={labels.save} tone="text-brand-ink" onPress={save} />
              </View>
            </Dialog.Content>
          </KeyboardAvoidingView>
        </Dialog.Portal>
      </Dialog>
    );
  }

  return (
    <Sheet visible={visible} onClose={onCancel} ground="grouped" accessibilityLabel={labels.title}>
      {/* 끌개: 36×5, ink-3 */}
      <View className="items-center pt-1.5 pb-2" importantForAccessibility="no-hide-descendants">
        <View className="w-9 h-[5px] rounded-full bg-ink-3/40" />
      </View>
      <NavBar
        title={labels.title}
        leading={{ kind: "text", label: labels.cancel, onPress: onCancel }}
        trailing={{ kind: "confirm", label: labels.save, onPress: save }}
      />
      <View className="mx-4 mt-3 h-12 flex-row items-center gap-2 pl-4 pr-2 rounded-panel bg-surface">
        <TextInput
          value={value}
          onChangeText={setValue}
          placeholder={labels.placeholder}
          maxLength={NICKNAME_MAX_LENGTH}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={save}
          accessibilityLabel={labels.title}
          accessibilityHint={labels.hint}
          maxFontSizeMultiplier={1.5}
          className="flex-1 h-full type-body-17 text-ink py-0"
          placeholderTextColorClassName="accent-ink-3"
          selectionColorClassName="accent-brand-ink"
          cursorColorClassName="accent-brand-ink"
        />
        {clear}
      </View>
      <Text
        className="type-footnote text-ink-3 text-right px-4 mt-2"
        importantForAccessibility="no"
        accessibilityElementsHidden
      >
        {counter}
      </Text>
    </Sheet>
  );
}
