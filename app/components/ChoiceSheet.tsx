// 목록에서 하나 고르는 시트 (설정 → 언어·표시 통화)
// - iOS: sheet-grouped 시트, 가운데 제목 + 닫기 원, 묶음 목록에서 선택한 행 끝에 brand-ink 체크
// - Android: 바텀 시트(끌개 + 왼쪽 제목), 앞쪽 M3 라디오
// 행을 고르면 체크를 옮기고 시트를 닫음. 고른 값은 시트가 다 내려간 뒤에 알림:
// 언어처럼 앱 전체를 다시 그리는 값이 내려가는 시트를 끊지 않고, iOS에서 실패 알림이 무시되지 않게 함
import { useState } from "react";
import { Text, View } from "react-native";
import ListGroup from "./ListGroup";
import { ChoiceRow } from "./ListRow";
import Sheet, { SheetHeader } from "./Sheet";

interface ChoiceSheetProps<T extends string> {
  visible: boolean;
  title: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onSelect: (value: T) => void;
  onClose: () => void;
  closeLabel: string;
  /** 목록 아래 안내 */
  footer?: string;
}

export default function ChoiceSheet<T extends string>({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
  closeLabel,
  footer,
}: ChoiceSheetProps<T>) {
  const [picked, setPicked] = useState<T | null>(null);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onClosed={() => {
        setPicked(null);
        if (picked != null) onSelect(picked);
      }}
      ground="grouped"
      androidGround="grouped"
      accessibilityLabel={title}
    >
      <SheetHeader title={title} onClose={onClose} closeLabel={closeLabel} />
      <ListGroup separatorInset="inset">
        {options.map((option) => (
          <ChoiceRow
            key={option.value}
            label={option.label}
            selected={(picked ?? value) === option.value}
            onPress={() => {
              setPicked(option.value);
              onClose();
            }}
            groupLabel={title}
          />
        ))}
      </ListGroup>
      {footer ? (
        <View className="px-8 mt-2 mb-2">
          <Text className="type-footnote text-ink-2">{footer}</Text>
        </View>
      ) : (
        <View className="h-4" />
      )}
    </Sheet>
  );
}
