// 포인트 색상 고르기 (Figma add-color, DESIGN.md Selection → Grid picks)
// 구독 노선 색 10개(5×2)와 HEX 직접 입력. 고른 견본은 2pt 민트(brand) 고리 + 흰 체크
// - iOS: sheet-grouped 시트. 견본은 surface 카드 안, 아래 "커스텀 색상" 카드(미리보기 원 + 입력 + 적용).
//   견본을 누르면 바로 반영하고 시트를 닫음
// - Android: M3 기본 대화상자(28, M3 Level 3). 견본은 고르기만 하고 [적용]으로 반영, [닫기]는 취소

import { Dialog } from "heroui-native";
import { Check } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import { isHexColor, normalizeHexInput } from "../domain/subscriptionForm";
import { useTranslation } from "../hooks/useTranslation";
import Button from "./Button";
import { OutlinedTextField } from "./OutlinedField";
import Sheet, { SheetHeader } from "./Sheet";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

// M3 Level 3 (DESIGN.md Shadow Vocabulary). Android 대화상자에만 씀
const LEVEL_3 = { boxShadow: "0 1px 3px rgba(0,0,0,0.30), 0 4px 8px 3px rgba(0,0,0,0.15)" };

/** 구독 노선 색 (DESIGN.md Subscription route colors). 이름은 접근성 문장용 */
export const SUBSCRIPTION_COLORS = [
  { name: "blue", hex: "#007AFF" },
  { name: "red", hex: "#FF3B30" },
  { name: "green", hex: "#34C759" },
  { name: "orange", hex: "#FF9500" },
  { name: "purple", hex: "#AF52DE" },
  { name: "pink", hex: "#FF2D55" },
  { name: "indigo", hex: "#5856D6" },
  { name: "teal", hex: "#00C7BE" },
  { name: "yellow", hex: "#FFD60A" },
  { name: "gray", hex: "#8E8E93" },
] as const;

const sameColor = (a: string, b: string) => a.toUpperCase() === b.toUpperCase();
const isPaletteColor = (hex: string) => SUBSCRIPTION_COLORS.some((c) => sameColor(c.hex, hex));

/** 색 이름 ("빨강"). 목록에 없는 색은 "사용자 색상 #FF5733" */
export function useColorName(): (hex: string) => string {
  const { t } = useTranslation();
  return (hex: string) => {
    const known = SUBSCRIPTION_COLORS.find((c) => sameColor(c.hex, hex));
    return known
      ? t(`design.colors.${known.name}`)
      : t("design.customSwatch", { hex: hex.toUpperCase() });
  };
}

function Swatch({
  hex,
  selected,
  label,
  onPress,
}: {
  hex: string;
  selected: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      className="size-[52px] items-center justify-center active:opacity-80"
    >
      {/* 고리는 견본에서 4 떨어진 2pt 민트 (DESIGN.md: 2pt mint ring) */}
      {selected ? <View className="absolute inset-0 rounded-full border-2 border-brand" /> : null}
      <View
        className="size-10 rounded-full items-center justify-center"
        style={{ backgroundColor: hex }}
      >
        {selected ? <Check size={20} strokeWidth={2.5} color="#FFFFFF" /> : null}
      </View>
    </Pressable>
  );
}

function SwatchGrid({ selected, onPick }: { selected: string; onPick: (hex: string) => void }) {
  const { t } = useTranslation();
  const rows = [SUBSCRIPTION_COLORS.slice(0, 5), SUBSCRIPTION_COLORS.slice(5)];
  return (
    <View className="gap-3">
      {rows.map((row) => (
        <View key={row[0].hex} className="flex-row justify-between">
          {row.map((c) => {
            const isSelected = sameColor(c.hex, selected);
            const name = t(`design.colors.${c.name}`);
            return (
              <Swatch
                key={c.hex}
                hex={c.hex}
                selected={isSelected}
                label={isSelected ? t("design.selected", { name }) : name}
                onPress={() => onPick(c.hex)}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

interface ColorPickerProps {
  visible: boolean;
  selected: string;
  onSelect: (hex: string) => void;
  onClose: () => void;
}

export default function ColorPicker(props: ColorPickerProps) {
  return IS_ANDROID ? <AndroidColorDialog {...props} /> : <IosColorSheet {...props} />;
}

/** 열 때마다 직접 입력 칸을 지금 색(목록에 없는 색이면)으로 채움 */
function useCustomInput(visible: boolean, selected: string) {
  const [custom, setCustom] = useState("");
  const [invalid, setInvalid] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setCustom(isPaletteColor(selected) ? "" : selected.toUpperCase());
    setInvalid(false);
  }, [visible, selected]);
  return {
    custom,
    invalid,
    setInvalid,
    change: (text: string) => {
      setCustom(normalizeHexInput(text));
      setInvalid(false);
    },
    clear: () => {
      setCustom("");
      setInvalid(false);
    },
  };
}

function IosColorSheet({ visible, selected, onSelect, onClose }: ColorPickerProps) {
  const { t } = useTranslation();
  const { ink3 } = useTokenColors();
  const input = useCustomInput(visible, selected);
  const valid = isHexColor(input.custom);

  const pick = (hex: string) => {
    onSelect(hex);
    onClose();
  };
  const apply = () => {
    if (!valid) {
      input.setInvalid(true);
      return;
    }
    pick(input.custom);
  };

  return (
    <Sheet visible={visible} onClose={onClose} accessibilityLabel={t("design.selectColorTitle")}>
      <SheetHeader
        title={t("design.selectColorTitle")}
        onClose={onClose}
        closeLabel={t("common.close")}
      />
      <View className="mx-4 rounded-panel bg-surface px-3 py-3">
        <SwatchGrid selected={selected} onPick={pick} />
      </View>

      <Text className="type-footnote text-ink-2 px-8 mt-5 mb-1.5">{t("design.customColor")}</Text>
      <View className="mx-4 rounded-panel bg-surface min-h-14 flex-row items-center gap-3 pl-4 pr-2 py-1.5">
        {/* 입력한 색 미리보기: 올바른 HEX면 채우고, 아니면 점선 원 */}
        {valid ? (
          <View className="size-6 rounded-full" style={{ backgroundColor: input.custom }} />
        ) : (
          <View
            className="size-6 rounded-full border border-dashed"
            style={{ borderColor: ink3 }}
          />
        )}
        <TextInput
          value={input.custom}
          onChangeText={input.change}
          placeholder={t("design.customColorPlaceholder")}
          accessibilityLabel={t("design.customColor")}
          accessibilityHint={input.invalid ? t("design.invalidColorError") : undefined}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          returnKeyType="done"
          onSubmitEditing={apply}
          className="type-body text-ink flex-1 py-0"
          style={{ lineHeight: undefined }}
          placeholderTextColorClassName="accent-ink-3"
          selectionColorClassName="accent-brand-ink"
          cursorColorClassName="accent-brand-ink"
        />
        <Button label={t("design.apply")} onPress={apply} className="h-11 px-5" />
      </View>
      {input.invalid ? (
        <Text className="type-footnote text-danger px-8 mt-1.5" accessibilityLiveRegion="polite">
          {t("design.invalidColorError")}
        </Text>
      ) : null}
      <View className="h-3" />
    </Sheet>
  );
}

function TextAction({ label, onPress }: { label: string; onPress: () => void }) {
  const { ripple } = useTokenColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      android_ripple={{ color: ripple, borderless: false }}
      className="h-10 min-w-12 px-3 rounded-circle items-center justify-center overflow-hidden"
    >
      <Text className="type-body-strong text-brand-ink">{label}</Text>
    </Pressable>
  );
}

function AndroidColorDialog({ visible, selected, onSelect, onClose }: ColorPickerProps) {
  const { t } = useTranslation();
  const input = useCustomInput(visible, selected);
  // [적용]을 누르기 전까지는 고르기만 함
  const [pending, setPending] = useState(selected);
  useEffect(() => {
    if (visible) setPending(selected);
  }, [visible, selected]);

  const apply = () => {
    if (input.custom) {
      if (!isHexColor(input.custom)) {
        input.setInvalid(true);
        return;
      }
      onSelect(input.custom);
    } else {
      onSelect(pending);
    }
    onClose();
  };

  return (
    <Dialog isOpen={visible} onOpenChange={(open) => (open ? null : onClose())}>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-scrim" />
        <Dialog.Content
          isSwipeable={false}
          className="mx-1 p-6 rounded-dialog bg-surface-sheet"
          style={LEVEL_3}
        >
          <Dialog.Title className="type-headline-small text-ink">
            {t("design.selectColorTitle")}
          </Dialog.Title>
          <View className="mt-4 -mx-1.5">
            <SwatchGrid
              selected={input.custom ? "" : pending}
              onPick={(hex) => {
                setPending(hex);
                input.clear();
              }}
            />
          </View>
          <OutlinedTextField
            label={t("design.customColor")}
            value={input.custom}
            onChangeText={input.change}
            placeholder={t("design.customColorPlaceholder")}
            autoCapitalize="characters"
            maxLength={7}
            ground="surface-sheet"
            containerClassName="mt-5"
            error={input.invalid ? t("design.invalidColorError") : undefined}
            errorA11y={input.invalid ? t("design.invalidColorError") : undefined}
          />
          <View className="flex-row justify-end gap-2 mt-6 -mr-3">
            <TextAction label={t("common.close")} onPress={onClose} />
            <TextAction label={t("design.apply")} onPress={apply} />
          </View>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}
