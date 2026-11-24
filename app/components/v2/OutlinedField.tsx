// Android M3 outlined text field (DESIGN.md Inputs → TextField Android)
// 56dp, 4px 모서리, 쉴 때 1px field-outline. 라벨은 테두리 위에 걸침 (바탕색으로 선을 끊음)
// - 포커스: 2px brand-ink 테두리 + brand-ink 라벨
// - 오류: 2px danger 테두리 + danger 라벨 + 끝 경고 아이콘 + 아래 안내 줄(Caption danger)
// - 비어 있으면 자리표시(ink-3)를 보여 줌 (오류 상태에서도)
// 드롭다운(노출형 메뉴)은 같은 상자에 ▾를 붙이고 누르면 SelectMenu가 열림
import { forwardRef, useRef, useState } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type PressableProps,
  type TextInputProps,
  type View as ViewType,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { CircleAlert } from "lucide-react-native";
import { useTokenColors } from "./useTokenColors";

type FieldState = "rest" | "focused" | "error";

// 테두리가 2px가 되면 안쪽 여백을 1px 줄여 글자가 움직이지 않게 함
const BOX: Record<FieldState, string> = {
  rest: "border border-field-outline px-4",
  focused: "border-2 border-brand-ink px-[15px]",
  error: "border-2 border-danger px-[15px]",
};
const LABEL: Record<FieldState, string> = {
  rest: "text-ink-2",
  focused: "text-brand-ink",
  error: "text-danger",
};

function FloatingLabel({ text, state }: { text: string; state: FieldState }) {
  return (
    <View className="absolute -top-2 left-3 px-1 bg-background" pointerEvents="none">
      <Text className={`type-caption ${LABEL[state]}`} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

function SupportingText({ message }: { message: string }) {
  return (
    <Text className="type-caption text-danger px-4 mt-1" accessibilityLiveRegion="polite">
      {message}
    </Text>
  );
}

/** M3 노출형 드롭다운의 ▾ (arrow_drop_down) */
function DropArrow({ color }: { color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path d="M7 10l5 5 5-5z" fill={color} />
    </Svg>
  );
}

interface OutlinedTextFieldProps
  extends Pick<
    TextInputProps,
    "keyboardType" | "maxLength" | "autoCapitalize" | "returnKeyType"
  > {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  prefix?: string;
  error?: string;
  errorA11y?: string;
  onBlur?: () => void;
}

export function OutlinedTextField({
  label,
  value,
  onChangeText,
  placeholder,
  prefix,
  error,
  errorA11y,
  onBlur,
  ...input
}: OutlinedTextFieldProps) {
  const { danger } = useTokenColors();
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const state: FieldState = error ? "error" : focused ? "focused" : "rest";
  return (
    <View className="mx-4">
      {/* 상자 어디를 눌러도(라벨·₩ 포함) 입력 칸에 포커스 (M3) */}
      <Pressable
        onPress={() => inputRef.current?.focus()}
        accessible={false}
        className={`h-14 rounded-chip flex-row items-center gap-1 ${BOX[state]}`}
      >
        {prefix ? <Text className="type-body text-ink-2">{prefix}</Text> : null}
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          accessibilityLabel={label}
          accessibilityHint={error ? errorA11y : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          className="type-body text-ink flex-1 h-full py-0 px-0"
          placeholderTextColorClassName="accent-ink-3"
          selectionColorClassName="accent-brand-ink"
          cursorColorClassName="accent-brand-ink"
          selectionHandleColorClassName="accent-brand-ink"
          underlineColorAndroidClassName="accent-transparent"
          {...input}
        />
        {error ? <CircleAlert size={22} color={danger} /> : null}
        <FloatingLabel text={label} state={state} />
      </Pressable>
      {error ? <SupportingText message={error} /> : null}
    </View>
  );
}

interface OutlinedSelectFieldProps extends Omit<PressableProps, "children"> {
  label: string;
  valueLabel: string;
  placeholder?: string;
  /** 메뉴가 열려 있으면 포커스 테두리 */
  open?: boolean;
}

/** 노출형 드롭다운 필드. SelectMenu 트리거로 쓰므로 받은 Pressable props를 그대로 넘김 */
export const OutlinedSelectField = forwardRef<ViewType, OutlinedSelectFieldProps>(
  function OutlinedSelectField({ label, valueLabel, placeholder, open = false, ...pressable }, ref) {
    const { ink2 } = useTokenColors();
    const state: FieldState = open ? "focused" : "rest";
    const empty = !valueLabel;
    return (
      <View className="mx-4">
        <Pressable
          ref={ref}
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${empty ? (placeholder ?? "") : valueLabel}`}
          accessibilityState={{ expanded: open }}
          {...pressable}
          // Select.Trigger가 빈 className을 넘기므로 펼친 뒤에 둠
          className={`h-14 rounded-chip flex-row items-center gap-1 pr-3 ${BOX[state]}`}
        >
          <Text
            className={`type-body flex-1 ${empty ? "text-ink-3" : "text-ink"}`}
            numberOfLines={1}
          >
            {empty ? (placeholder ?? label) : valueLabel}
          </Text>
          <DropArrow color={ink2} />
          {/* 비어 있으면 라벨이 자리표시 역할을 하므로 테두리 위에 올리지 않음 (M3) */}
          {empty && !open ? null : <FloatingLabel text={label} state={state} />}
        </Pressable>
      </View>
    );
  },
);
