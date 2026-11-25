// 목록에서 고르는 입력 칸 (상세 수정·구독 추가 공용)
// SelectMenu를 플랫폼 트리거로 감쌈: iOS는 FormPickerRow(⌃⌄), Android는 M3 노출형 드롭다운 필드
import type { ReactNode } from "react";
import { Platform } from "react-native";
import { FormPickerRow, type Provenance } from "./FormRow";
import { type FieldGround, OutlinedSelectField } from "./OutlinedField";
import SelectMenu, { type SelectMenuOption } from "./SelectMenu";

interface FormSelectProps<V extends string> {
  label: string;
  value: V | "";
  options: readonly SelectMenuOption<V>[];
  onChange: (value: V) => void;
  placeholder?: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** "AI로 채움" (iOS는 라벨 아래, Android는 supporting으로 넘김) */
  provenance?: Provenance;
  /** Android 필드 바탕·아래 줄 */
  ground?: FieldGround;
  supporting?: ReactNode;
}

export default function FormSelect<V extends string>({
  label,
  value,
  options,
  onChange,
  placeholder,
  isOpen,
  onOpenChange,
  provenance,
  ground,
  supporting,
}: FormSelectProps<V>) {
  const valueLabel = options.find((o) => o.value === value)?.label ?? "";
  return (
    <SelectMenu
      value={value}
      options={options}
      onChange={onChange}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      {Platform.OS === "android" ? (
        <OutlinedSelectField
          label={label}
          valueLabel={valueLabel}
          placeholder={placeholder}
          open={isOpen}
          ground={ground}
          supporting={supporting}
          accessibilityExtra={provenance?.accessibilityLabel}
        />
      ) : (
        <FormPickerRow
          label={label}
          valueLabel={valueLabel}
          placeholder={placeholder}
          provenance={provenance}
        />
      )}
    </SelectMenu>
  );
}
