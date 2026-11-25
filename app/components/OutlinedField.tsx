// Android M3 outlined text field (DESIGN.md Inputs → TextField Android)
// 56dp, 4px 모서리, 쉴 때 1px field-outline. 라벨은 테두리 위에 걸침 (바탕색으로 선을 끊음)
// - 포커스: 2px brand-ink 테두리 + brand-ink 라벨
// - 오류: 2px danger 테두리 + danger 라벨 + 끝 경고 아이콘 + 아래 안내 줄(Caption danger)
// - 비어 있으면 자리표시(ink-3)를 보여 줌 (오류 상태에서도)
// 드롭다운(노출형 메뉴)은 같은 상자에 ▾를 붙이고 누르면 SelectMenu가 열림
// 바탕(ground): 라벨이 테두리 선을 끊을 때 쓰는 색. 상세는 bg, 구독 추가(M3 전체 화면 대화상자)는 surface
// 아래 줄(supporting): 오류가 없을 때 상자 아래에 둘 내용 ("AI로 채움", "≈ ₩29,000")

import { CircleAlert } from "lucide-react-native";
import { forwardRef, type ReactNode, useRef, useState } from "react";
import {
  Pressable,
  type PressableInstance,
  type PressableProps,
  Text,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from "react-native";
import Svg, { Path } from "react-native-svg";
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

export type FieldGround = "background" | "surface" | "surface-sheet";
const GROUND: Record<FieldGround, string> = {
  background: "bg-background",
  surface: "bg-surface",
  "surface-sheet": "bg-surface-sheet",
};

function FloatingLabel({
  text,
  state,
  ground,
}: {
  text: string;
  state: FieldState;
  ground: FieldGround;
}) {
  return (
    <View className={`absolute -top-2 left-3 px-1 ${GROUND[ground]}`} pointerEvents="none">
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
    | "keyboardType"
    | "maxLength"
    | "autoCapitalize"
    | "returnKeyType"
    | "autoFocus"
    | "onSubmitEditing"
    | "selectTextOnFocus"
  > {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /** 입력 칸 끝에 둘 요소 (지우기 버튼). 오류 아이콘보다 앞 */
  trailing?: ReactNode;
  placeholder?: string;
  prefix?: string;
  /** 앞글자와 값 사이를 띄울지 ("₩ 13,500" 상세 수정 / "$20.00" 구독 추가 Figma) */
  prefixGap?: boolean;
  /** 값 뒤 글자 ("일"). 값이 있을 때만 */
  suffix?: string;
  error?: string;
  errorA11y?: string;
  onBlur?: () => void;
  ground?: FieldGround;
  supporting?: ReactNode;
  /** 바깥 여백. 기본은 화면 끝에서 16 (Select.Trigger가 className을 덮어쓰므로 이름을 따로 둠) */
  containerClassName?: string;
}

export function OutlinedTextField({
  label,
  value,
  onChangeText,
  placeholder,
  prefix,
  prefixGap = true,
  suffix,
  error,
  errorA11y,
  onBlur,
  ground = "background",
  supporting,
  containerClassName = "mx-4",
  trailing,
  ...input
}: OutlinedTextFieldProps) {
  const { danger } = useTokenColors();
  const inputRef = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  const state: FieldState = error ? "error" : focused ? "focused" : "rest";
  // M3: 비어 있고 포커스·오류가 없으면 라벨이 상자 안에 쉼(자리표시 자리). 오류일 때는 라벨을 올리고 자리표시를 보여 줌
  const resting = !value && !focused && !error && !prefix;
  // 상자를 눌러 포커스하면 Android는 커서를 맨 앞에 둠. 칸이 꽉 찬 입력(maxLength)은 그 상태로 숫자를 치거나
  // 지워도 바뀌지 않으므로 커서를 값 끝으로 옮김 (전체 선택하는 칸은 선택을 그대로 둠)
  const focusAtEnd = () => {
    const field = inputRef.current;
    if (!field) return;
    field.focus();
    if (input.selectTextOnFocus) return;
    const end = value?.length ?? 0;
    field.setSelection(end, end);
  };
  return (
    <View className={containerClassName}>
      {/* 상자 어디를 눌러도(라벨·₩ 포함) 입력 칸에 포커스 (M3) */}
      <Pressable
        onPress={focusAtEnd}
        accessible={false}
        className={`h-14 rounded-chip flex-row items-center ${BOX[state]}`}
      >
        {prefix ? (
          <Text className={`type-body text-ink-2 ${prefixGap ? "mr-1" : ""}`}>{prefix}</Text>
        ) : null}
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={resting ? label : placeholder}
          accessibilityLabel={label}
          accessibilityHint={error ? errorA11y : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          className={`type-body text-ink h-full py-0 px-0 ${suffix && value ? "" : "flex-1"}`}
          placeholderTextColorClassName="accent-ink-3"
          selectionColorClassName="accent-brand-ink"
          cursorColorClassName="accent-brand-ink"
          selectionHandleColorClassName="accent-brand-ink"
          underlineColorAndroidClassName="accent-transparent"
          {...input}
        />
        {suffix && value ? <Text className="type-body text-ink flex-1">{suffix}</Text> : null}
        {trailing}
        {error ? <CircleAlert size={22} color={danger} style={{ marginLeft: 4 }} /> : null}
        {resting ? null : <FloatingLabel text={label} state={state} ground={ground} />}
      </Pressable>
      {error ? <SupportingText message={error} /> : supporting}
    </View>
  );
}

interface OutlinedSelectFieldProps extends Omit<PressableProps, "children"> {
  label: string;
  valueLabel: string;
  placeholder?: string;
  /** 메뉴가 열려 있으면 포커스 테두리 */
  open?: boolean;
  ground?: FieldGround;
  supporting?: ReactNode;
  /** 바깥 여백. 기본은 화면 끝에서 16 (Select.Trigger가 className을 덮어쓰므로 이름을 따로 둠) */
  containerClassName?: string;
  /** 읽어 줄 때 덧붙일 말 ("사진에서 AI로 채운 값이에요") */
  accessibilityExtra?: string;
}

/** 노출형 드롭다운 필드. SelectMenu 트리거로 쓰므로 받은 Pressable props를 그대로 넘김 */
export const OutlinedSelectField = forwardRef<PressableInstance, OutlinedSelectFieldProps>(
  function OutlinedSelectField(
    {
      label,
      valueLabel,
      placeholder,
      open = false,
      ground = "background",
      supporting,
      containerClassName = "mx-4",
      accessibilityExtra,
      ...pressable
    },
    ref,
  ) {
    const { ink2 } = useTokenColors();
    const state: FieldState = open ? "focused" : "rest";
    const empty = !valueLabel;
    return (
      <View className={containerClassName}>
        <Pressable
          ref={ref}
          accessibilityRole="button"
          accessibilityLabel={[label, empty ? (placeholder ?? "") : valueLabel, accessibilityExtra]
            .filter(Boolean)
            .join(", ")}
          accessibilityState={{ expanded: open }}
          {...pressable}
          // Select.Trigger가 빈 className을 넘기므로 펼친 뒤에 둠
          className={`h-14 rounded-chip flex-row items-center gap-1 pr-3 ${BOX[state]}`}
        >
          {/* M3: 비어 있고 닫혀 있으면 라벨이 상자 안에 쉼. 열리면 라벨이 테두리로 올라가고 자리표시를 보여 줌 */}
          <Text
            className={`type-body flex-1 ${empty ? "text-ink-3" : "text-ink"}`}
            numberOfLines={1}
          >
            {empty ? (open ? (placeholder ?? "") : label) : valueLabel}
          </Text>
          <DropArrow color={ink2} />
          {/* 비어 있으면 라벨이 자리표시 역할을 하므로 테두리 위에 올리지 않음 (M3) */}
          {empty && !open ? null : <FloatingLabel text={label} state={state} ground={ground} />}
        </Pressable>
        {supporting}
      </View>
    );
  },
);
