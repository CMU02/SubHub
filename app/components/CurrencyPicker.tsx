// 표시 통화 고르기 (설정 → 통화). 언어 목록과 같은 고르기 행(ChoiceRow)을 시트에 담음
// - iOS: sheet-grouped 시트, 가운데 제목 + 닫기 원, 묶음 목록에서 선택한 행 끝에 brand-ink 체크
// - Android: 바텀 시트(끌개 + 왼쪽 제목), 앞쪽 M3 라디오
// 행을 고르면 바로 적용하고 시트를 닫음. 아래 Footnote로 구독 금액은 원래 통화 그대로라고 알림
import { Text, View } from "react-native";
import { DISPLAY_CURRENCIES, type DisplayCurrency } from "../domain/money";
import ListGroup from "./ListGroup";
import { ChoiceRow } from "./ListRow";
import Sheet, { SheetHeader } from "./Sheet";

interface CurrencyPickerProps {
  visible: boolean;
  value: DisplayCurrency;
  onSelect: (currency: DisplayCurrency) => void;
  onClose: () => void;
  labels: {
    title: string;
    close: string;
    footer: string;
    /** 통화별 이름 ("원 (₩)") */
    option: (currency: DisplayCurrency) => string;
  };
}

export default function CurrencyPicker({
  visible,
  value,
  onSelect,
  onClose,
  labels,
}: CurrencyPickerProps) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      ground="grouped"
      androidGround="grouped"
      accessibilityLabel={labels.title}
    >
      <SheetHeader title={labels.title} onClose={onClose} closeLabel={labels.close} />
      <ListGroup separatorInset="inset">
        {DISPLAY_CURRENCIES.map((code) => (
          <ChoiceRow
            key={code}
            label={labels.option(code)}
            selected={value === code}
            onPress={() => onSelect(code)}
            groupLabel={labels.title}
          />
        ))}
      </ListGroup>
      <View className="px-8 mt-2 mb-2">
        <Text className="type-footnote text-ink-2">{labels.footer}</Text>
      </View>
    </Sheet>
  );
}
