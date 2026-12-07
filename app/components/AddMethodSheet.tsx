// 구독 추가 방법 시트 (Figma add-method, DESIGN.md Buttons → Order: 촬영 먼저, 직접 입력 다음, 인기 서비스 목록 마지막)
// - iOS: sheet-grouped 바탕 위 surface 묶음 카드에 세 행. 앞쪽 40 타일(촬영은 brand 채움, 직접 입력·인기 서비스는 surface-2), 남은 횟수 칩, › 꺾쇠
// - Android: M3 바텀 시트의 목록 행(72). 앞쪽 40 원, 남은 횟수 칩, 꺾쇠 없음
// 아래 Footnote로 촬영 횟수가 일주일마다 다시 생긴다는 안내

import * as Haptics from "expo-haptics";
import { Camera, ChevronRight, Pencil, Search } from "lucide-react-native";
import type { ReactNode } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useTranslation } from "../hooks/useTranslation";
import ListGroup from "./ListGroup";
import Sheet, { SheetHeader } from "./Sheet";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

interface AddMethodSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectCamera: () => void;
  onSelectManual: () => void;
  /** [인기 서비스에서 고르기] */
  onSelectPreset: () => void;
  /** 남은 AI 촬영 횟수 */
  aiPhotoCount: number;
  /** 시트가 완전히 내려간 뒤 (고른 방법으로 넘어가는 시점) */
  onClosed?: () => void;
}

interface MethodRowProps {
  leading: ReactNode;
  /** 앞쪽 바탕: 촬영은 brand(주 행동), 직접 입력·인기 서비스는 surface-2 */
  tone: "brand" | "neutral";
  title: string;
  subtitle: string;
  chip?: string;
  onPress: () => void;
  accessibilityLabel: string;
}

function MethodRow({
  leading,
  tone,
  title,
  subtitle,
  chip,
  onPress,
  accessibilityLabel,
}: MethodRowProps) {
  const { ink3, ripple } = useTokenColors();
  const well = tone === "brand" ? "bg-brand" : "bg-surface-2";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={subtitle}
      android_ripple={{ color: ripple }}
      className={
        IS_ANDROID
          ? "min-h-[72px] flex-row items-center gap-4 px-6 py-2"
          : "min-h-[72px] flex-row items-center gap-3 pl-4 pr-3 py-3 bg-surface active:bg-surface-2"
      }
    >
      <View
        className={`size-10 items-center justify-center ${IS_ANDROID ? "rounded-full" : "rounded-tile"} ${well}`}
      >
        {leading}
      </View>
      <View className="flex-1 min-w-0">
        <Text className="type-body-strong text-ink" numberOfLines={1}>
          {title}
        </Text>
        <Text className="type-footnote text-ink-2">{subtitle}</Text>
      </View>
      {chip ? (
        <View className="h-6 px-2 rounded-chip bg-surface-2 justify-center">
          <Text
            className="type-caption-strong text-ink-2"
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {chip}
          </Text>
        </View>
      ) : null}
      {IS_ANDROID ? null : (
        <View className="w-5 items-end">
          <ChevronRight size={18} strokeWidth={2.25} color={ink3} />
        </View>
      )}
    </Pressable>
  );
}

export default function AddMethodSheet({
  visible,
  onClose,
  onSelectCamera,
  onSelectManual,
  onSelectPreset,
  aiPhotoCount,
  onClosed,
}: AddMethodSheetProps) {
  const { t } = useTranslation();
  const { onBrand, ink2 } = useTokenColors();
  const title = t("addMethod.title");
  const chip = t("addMethod.remaining", { count: String(aiPhotoCount) });

  const tap = (action: () => void) => () => {
    if (!IS_ANDROID) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    action();
  };

  const rows = [
    <MethodRow
      key="camera"
      tone="brand"
      leading={<Camera size={22} color={onBrand} />}
      title={t("addMethod.camera")}
      subtitle={t("addMethod.cameraSubtitle")}
      chip={chip}
      onPress={tap(onSelectCamera)}
      accessibilityLabel={`${t("addMethod.camera")}, ${chip}`}
    />,
    <MethodRow
      key="manual"
      tone="neutral"
      leading={<Pencil size={20} color={ink2} />}
      title={t("addMethod.manual")}
      subtitle={t("addMethod.manualSubtitle")}
      onPress={tap(onSelectManual)}
      accessibilityLabel={t("addMethod.manual")}
    />,
    <MethodRow
      key="preset"
      tone="neutral"
      leading={<Search size={20} color={ink2} />}
      title={t("addMethod.preset")}
      subtitle={t("addMethod.presetSubtitle")}
      onPress={tap(onSelectPreset)}
      accessibilityLabel={t("addMethod.preset")}
    />,
  ];

  return (
    <Sheet visible={visible} onClose={onClose} onClosed={onClosed} accessibilityLabel={title}>
      <SheetHeader title={title} onClose={onClose} closeLabel={t("common.close")} />
      {IS_ANDROID ? <View>{rows}</View> : <ListGroup separatorInset="tile">{rows}</ListGroup>}
      <Text
        className={`type-footnote text-ink-2 ${IS_ANDROID ? "px-6 mt-2 mb-2" : "px-8 mt-3 mb-1"}`}
      >
        {t("addMethod.weeklyNote")}
      </Text>
    </Sheet>
  );
}
