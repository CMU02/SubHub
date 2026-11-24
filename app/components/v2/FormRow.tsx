// iOS 폼 행 (DESIGN.md Lists → FormRow iOS, Inputs → iOS 입력은 inset-grouped 안의 inline FormRow)
// 왼쪽 라벨(Body ink), 오른쪽 값. 값 열은 모든 행에서 같은 오른쪽 끝에 오도록 맨 끝 20pt 칸을 비워 둠
// - Text: 오른쪽 정렬 입력(ink). ₩ 같은 앞글자와 자리표시(ink-3)는 선택
// - Picker: 고른 값(ink-2) + 위아래 꺾쇠(chevrons-up-down, Menu). 누르면 메뉴
// - Nav: 다른 화면·시트로 가는 행. 값 자리에 타일·색 견본 + › 꺾쇠
// - Error: 라벨이 danger, 끝 칸에 경고 아이콘, 행 아래 danger 안내 줄
import { forwardRef, useRef, type ReactNode } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type PressableProps,
  type TextInputProps,
  type View as ViewType,
} from "react-native";
import { ChevronRight, ChevronsUpDown, CircleAlert } from "lucide-react-native";
import { useTokenColors } from "./useTokenColors";

const ROW = "min-h-[52px] flex-row items-center gap-2 pl-4 pr-4 py-2.5";
const NO_LINE_HEIGHT = { lineHeight: undefined };

function Label({ text, error }: { text: string; error?: boolean }) {
  return (
    <Text className={`type-body ${error ? "text-danger" : "text-ink"}`} numberOfLines={1}>
      {text}
    </Text>
  );
}

function ErrorLine({ message }: { message: string }) {
  return (
    <Text className="type-footnote text-danger px-4 -mt-1 pb-2.5" accessibilityLiveRegion="polite">
      {message}
    </Text>
  );
}

interface FormTextRowProps
  extends Pick<
    TextInputProps,
    "keyboardType" | "maxLength" | "onFocus" | "onBlur" | "autoCapitalize" | "returnKeyType"
  > {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** 값 앞 글자 (₩, $). 값이 있을 때만 붙임 */
  prefix?: string;
  error?: string;
  errorA11y?: string;
}

export function FormTextRow({
  label,
  value,
  onChangeText,
  placeholder,
  prefix,
  error,
  errorA11y,
  ...input
}: FormTextRowProps) {
  const { danger } = useTokenColors();
  const inputRef = useRef<TextInput>(null);
  return (
    <View>
      {/* 행 어디를 눌러도(라벨 포함) 입력 칸에 포커스 */}
      <Pressable onPress={() => inputRef.current?.focus()} accessible={false} className={ROW}>
        <Label text={label} error={!!error} />
        <View className="flex-1 flex-row items-center justify-end min-w-0">
          <TextInput
            ref={inputRef}
            // 앞글자(₩)는 값에 붙여 보여 줌. 입력을 정리할 때 숫자 외 글자는 지워짐
            value={prefix && value ? `${prefix}${value}` : value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            accessibilityLabel={label}
            accessibilityHint={error ? errorA11y : undefined}
            className="type-body text-ink text-right flex-1 py-0 min-w-0"
            // iOS 입력 칸은 줄 높이가 있으면 글자가 아래로 내려가 라벨과 어긋나므로 줄 높이만 뺌
            style={NO_LINE_HEIGHT}
            placeholderTextColorClassName="accent-ink-3"
            selectionColorClassName="accent-brand-ink"
            cursorColorClassName="accent-brand-ink"
            {...input}
          />
        </View>
        <View className="w-5 items-end">
          {error ? <CircleAlert size={20} color={danger} accessibilityElementsHidden /> : null}
        </View>
      </Pressable>
      {error ? <ErrorLine message={error} /> : null}
    </View>
  );
}

interface FormPickerRowProps extends Omit<PressableProps, "children"> {
  label: string;
  valueLabel: string;
  /** 값이 없을 때 (ink-3) */
  placeholder?: string;
}

/** 메뉴를 여는 행. SelectMenu 트리거로 쓰므로 받은 Pressable props를 그대로 넘김 */
export const FormPickerRow = forwardRef<ViewType, FormPickerRowProps>(function FormPickerRow(
  { label, valueLabel, placeholder, ...pressable },
  ref,
) {
  const { ink2 } = useTokenColors();
  const empty = !valueLabel;
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${empty ? (placeholder ?? "") : valueLabel}`}
      {...pressable}
      // Select.Trigger가 빈 className을 넘기므로 펼친 뒤에 둠
      className={`${ROW} bg-surface active:bg-surface-2`}
    >
      <Label text={label} />
      <Text
        className={`type-body flex-1 text-right ${empty ? "text-ink-3" : "text-ink-2"}`}
        numberOfLines={1}
      >
        {empty ? placeholder : valueLabel}
      </Text>
      <View className="w-5 items-end">
        <ChevronsUpDown size={16} strokeWidth={2.25} color={ink2} />
      </View>
    </Pressable>
  );
});

interface FormNavRowProps {
  label: string;
  /** 값 자리 (아이콘 타일, 색 견본 + HEX 등) */
  value: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
}

export function FormNavRow({ label, value, onPress, accessibilityLabel, accessibilityHint }: FormNavRowProps) {
  const { ink2 } = useTokenColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      className={`${ROW} bg-surface active:bg-surface-2`}
    >
      <Label text={label} />
      <View className="flex-1 flex-row items-center justify-end gap-2">{value}</View>
      <View className="w-5 items-end">
        <ChevronRight size={18} strokeWidth={2.25} color={ink2} />
      </View>
    </Pressable>
  );
}
