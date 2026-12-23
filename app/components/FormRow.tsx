// iOS 폼 행 (DESIGN.md Lists → FormRow iOS, Inputs → iOS 입력은 inset-grouped 안의 inline FormRow)
// 왼쪽 라벨(Body ink), 오른쪽 값. 값 열은 모든 행에서 같은 오른쪽 끝에 오도록 맨 끝 20pt 칸을 비워 둠
// - Text: 오른쪽 정렬 입력(ink). ₩ 같은 앞글자와 자리표시(ink-3)는 선택
// - Picker: 고른 값(ink-2) + 위아래 꺾쇠(chevrons-up-down, Menu). 누르면 메뉴
// - Nav: 다른 화면·시트로 가는 행. 값 자리에 타일·색 견본 + › 꺾쇠
// - Error: 라벨이 danger, 끝 칸에 경고 아이콘, 행 아래 danger 안내 줄
// - Segment: 라벨 + 오른쪽 기본 세그먼트(결제 주기 매월·매년·매주)
// - Amount: 라벨 + 통화 알약(메뉴) + 오른쪽 금액 입력(Body Strong)과 원화 환산 줄
// 사진(OCR)·인기 서비스 목록이 채운 칸은 라벨 아래에 출처 표시 (provenance: "AI로 채움"·"목록에서 채움")

import { ChevronRight, ChevronsUpDown, CircleAlert } from "lucide-react-native";
import { forwardRef, type ReactNode, useRef } from "react";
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
import ProvenanceTag from "./ProvenanceTag";
import { useTokenColors } from "./useTokenColors";

const ROW = "min-h-[52px] flex-row items-center gap-2 pl-4 pr-4 py-2.5";
const NO_LINE_HEIGHT = { lineHeight: undefined };

/** 출처 표시 문구 (화면에 보일 글자 + 읽어 줄 문장)와 종류 (ProvenanceTag 참고) */
export interface Provenance {
  label: string;
  accessibilityLabel: string;
  kind?: "ai" | "preset";
}

function Label({
  text,
  error,
  provenance,
}: {
  text: string;
  error?: boolean;
  provenance?: Provenance;
}) {
  const label = (
    <Text className={`type-body ${error ? "text-danger" : "text-ink"}`} numberOfLines={1}>
      {text}
    </Text>
  );
  if (!provenance || error) return label;
  return (
    <View className="gap-0.5">
      {label}
      <ProvenanceTag
        label={provenance.label}
        accessibilityLabel={provenance.accessibilityLabel}
        kind={provenance.kind}
      />
    </View>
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
    | "keyboardType"
    | "maxLength"
    | "onFocus"
    | "onBlur"
    | "autoCapitalize"
    | "returnKeyType"
    | "selectTextOnFocus"
  > {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** 값 앞 글자 (₩, $). 값이 있을 때만 붙임 */
  prefix?: string;
  /** 값 뒤 글자 ("일"). 값이 있을 때만, 입력 칸 밖에 붙임 */
  suffix?: string;
  error?: string;
  errorA11y?: string;
  provenance?: Provenance;
  /**
   * column: 꺾쇠 칸(20)을 비워 값이 꺾쇠 행과 같은 끝에 옴 (상세 수정)
   * edge: 값이 행 끝(16)까지 옴 (구독 추가 Figma). 오류 아이콘이 있을 때만 끝 칸을 씀
   */
  align?: "column" | "edge";
}

export function FormTextRow({
  label,
  value,
  onChangeText,
  placeholder,
  prefix,
  suffix,
  error,
  errorA11y,
  provenance,
  align = "column",
  ...input
}: FormTextRowProps) {
  const { danger } = useTokenColors();
  const inputRef = useRef<TextInputInstance>(null);
  return (
    <View>
      {/* 행 어디를 눌러도(라벨 포함) 입력 칸에 포커스 */}
      <Pressable onPress={() => inputRef.current?.focus()} accessible={false} className={ROW}>
        <Label text={label} error={!!error} provenance={provenance} />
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
          {suffix && value ? <Text className="type-body text-ink">{suffix}</Text> : null}
        </View>
        {align === "column" || error ? (
          <View className="w-5 items-end">
            {error ? <CircleAlert size={20} color={danger} accessibilityElementsHidden /> : null}
          </View>
        ) : null}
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
  provenance?: Provenance;
}

/** 메뉴를 여는 행. SelectMenu 트리거로 쓰므로 받은 Pressable props를 그대로 넘김 */
export const FormPickerRow = forwardRef<PressableInstance, FormPickerRowProps>(
  function FormPickerRow({ label, valueLabel, placeholder, provenance, ...pressable }, ref) {
    const { ink2 } = useTokenColors();
    const empty = !valueLabel;
    return (
      <Pressable
        ref={ref}
        accessibilityRole="button"
        accessibilityLabel={[
          label,
          empty ? (placeholder ?? "") : valueLabel,
          provenance?.accessibilityLabel,
        ]
          .filter(Boolean)
          .join(", ")}
        {...pressable}
        // Select.Trigger가 빈 className을 넘기므로 펼친 뒤에 둠
        className={`${ROW} bg-surface active:bg-surface-2`}
      >
        <Label text={label} provenance={provenance} />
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
  },
);

interface FormNavRowProps {
  label: string;
  /** 값 자리 (아이콘 타일, 색 견본 + HEX 등) */
  value: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
}

export function FormNavRow({
  label,
  value,
  onPress,
  accessibilityLabel,
  accessibilityHint,
}: FormNavRowProps) {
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

interface FormSegmentRowProps {
  label: string;
  provenance?: Provenance;
  /** 오른쪽 세그먼트 (components/Segmented) */
  children: ReactNode;
}

/** 라벨 + 오른쪽 기본 세그먼트 (결제 주기). 세그먼트는 행의 오른쪽 끝(16)까지 */
export function FormSegmentRow({ label, provenance, children }: FormSegmentRowProps) {
  return (
    <View className="min-h-[52px] flex-row items-center gap-3 pl-4 pr-4 py-1.5">
      <View className="flex-1 min-w-0">
        <Label text={label} provenance={provenance} />
      </View>
      <View className="w-[204px]">{children}</View>
    </View>
  );
}

interface CurrencyPillProps extends Omit<PressableProps, "children"> {
  code: string;
  accessibilityLabel: string;
}

/** 요금 행 안의 통화 알약 (surface-2, "USD ⌃⌄"). SelectMenu 트리거로 씀 */
export const CurrencyPill = forwardRef<PressableInstance, CurrencyPillProps>(function CurrencyPill(
  { code, accessibilityLabel, ...pressable },
  ref,
) {
  const { ink2 } = useTokenColors();
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      {...pressable}
      className="h-8 pl-2.5 pr-2 rounded-thumb bg-surface-2 flex-row items-center gap-1 active:opacity-70"
    >
      <Text className="type-body-strong text-ink">{code}</Text>
      <ChevronsUpDown size={14} strokeWidth={2.25} color={ink2} />
    </Pressable>
  );
});

interface FormAmountRowProps extends Pick<TextInputProps, "keyboardType" | "onBlur"> {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  prefix?: string;
  /** 원화 환산 줄 ("≈ ₩29,000") */
  converted?: string;
  /** 통화 알약 (SelectMenu로 감싼 CurrencyPill) */
  currency: ReactNode;
  error?: string;
  errorA11y?: string;
  provenance?: Provenance;
}

/** 요금 행: 라벨 | 통화 알약 | 금액(Body Strong, 오른쪽 정렬) + 환산 줄 */
export function FormAmountRow({
  label,
  value,
  onChangeText,
  placeholder,
  prefix,
  converted,
  currency,
  error,
  errorA11y,
  provenance,
  ...input
}: FormAmountRowProps) {
  const { danger } = useTokenColors();
  const inputRef = useRef<TextInputInstance>(null);
  const shown = prefix && value ? `${prefix}${value}` : value;
  return (
    <View>
      <Pressable onPress={() => inputRef.current?.focus()} accessible={false} className={ROW}>
        <Label text={label} error={!!error} provenance={provenance} />
        <View className="flex-1 flex-row items-center justify-end gap-3 min-w-0">
          {currency}
          {/* 금액 열은 내용 폭만큼만 (통화 알약이 금액 바로 앞에 붙도록) */}
          <View className="items-end shrink min-w-16">
            {/* 입력 칸이 스스로 재는 폭은 쉼표가 붙기 전 값이라 ₩ 왼쪽이 잘림
                → 같은 글자를 보이지 않게 깔아 폭을 정하고(커서 자리 4 포함) 입력 칸은 그 위를 채움 */}
            <View className="min-w-16 max-w-full">
              <Text
                className="type-body-strong text-right pl-1 opacity-0"
                numberOfLines={1}
                importantForAccessibility="no"
                accessibilityElementsHidden
              >
                {shown || placeholder || " "}
              </Text>
              <TextInput
                ref={inputRef}
                value={shown}
                onChangeText={onChangeText}
                placeholder={placeholder}
                accessibilityLabel={label}
                accessibilityHint={error ? errorA11y : undefined}
                className="absolute inset-0 type-body-strong text-ink text-right py-0"
                style={NO_LINE_HEIGHT}
                placeholderTextColorClassName="accent-ink-3"
                selectionColorClassName="accent-brand-ink"
                cursorColorClassName="accent-brand-ink"
                {...input}
              />
            </View>
            {converted ? (
              <Text className="type-footnote text-ink-2 text-right max-w-full" numberOfLines={1}>
                {converted}
              </Text>
            ) : null}
          </View>
        </View>
        {error ? (
          <View className="w-5 items-end">
            <CircleAlert size={20} color={danger} accessibilityElementsHidden />
          </View>
        ) : null}
      </Pressable>
      {error ? <ErrorLine message={error} /> : null}
    </View>
  );
}
