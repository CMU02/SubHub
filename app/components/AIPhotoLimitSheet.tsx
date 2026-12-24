// AI 촬영 횟수를 다 썼을 때의 시트 (Figma capture ai-limit, DESIGN.md Buttons: 주 행동이 먼저)
// - iOS: sheet-grouped 바탕, 왼쪽 제목(Headline) + 오른쪽 닫기 원, surface 안내 카드, Primary · Outline. 좌우 16
// - Android: M3 바텀 시트(끌개·Level 3는 Sheet가 그림), sheet-grouped 바탕, 왼쪽 제목(Title Medium), 같은 카드와 버튼. 좌우 24
// - 안내: "이번 주 AI 촬영을 모두 썼어요. 11월 30일 (월)에 3회가 다시 생겨요."
// - Primary "광고 보고 1회 더 촬영" (보상형 광고). 광고를 불러오는 중이거나 오늘 받을 수 있는 횟수를 다 쓰면 막고 이유를 라벨로 보여 줌
//   보상은 촬영 1회뿐이며 게임 같은 보상 표현은 쓰지 않음 (DESIGN.md Do's and Don'ts)

import { X } from "lucide-react-native";
import { Platform, Pressable, Text, View } from "react-native";
import { useTranslation } from "../hooks/useTranslation";
import Button from "./Button";
import Sheet from "./Sheet";
import { useTokenColors } from "./useTokenColors";

const IS_ANDROID = Platform.OS === "android";

interface AIPhotoLimitSheetProps {
  visible: boolean;
  onClose: () => void;
  /** 시트가 완전히 내려간 뒤 (고른 행동으로 넘어가는 시점) */
  onClosed?: () => void;
  onWatchAd: () => void;
  onManualInput: () => void;
  isAdLoading: boolean;
  canWatchAd: boolean;
  /** 다음 주간 충전일. 모르면 "일주일마다" 안내 */
  nextResetDate: Date | null;
  /** 주간 충전 횟수 */
  refillCount: number;
}

export default function AIPhotoLimitSheet({
  visible,
  onClose,
  onClosed,
  onWatchAd,
  onManualInput,
  isAdLoading,
  canWatchAd,
  nextResetDate,
  refillCount,
}: AIPhotoLimitSheetProps) {
  const { t } = useTranslation();
  const { ink2 } = useTokenColors();
  const title = t("aiLimit.title");
  const count = String(refillCount);

  let message = t("aiLimit.messageWeekly", { count });
  if (nextResetDate) {
    const date = t("aiLimit.date", {
      month: String(nextResetDate.getMonth() + 1),
      monthShort: t("upcomingPayments.monthShort").split(",")[nextResetDate.getMonth()] ?? "",
      day: String(nextResetDate.getDate()),
      weekday: t("upcomingPayments.weekdaysShort").split(",")[nextResetDate.getDay()] ?? "",
    });
    message = t("aiLimit.message", { date, count });
  }

  const adLabel = !canWatchAd
    ? t("aiLimit.adDone")
    : isAdLoading
      ? t("aiLimit.adLoading")
      : t("aiLimit.watchAd");
  const gutter = IS_ANDROID ? "px-6" : "px-4";

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onClosed={onClosed}
      androidGround="grouped"
      accessibilityLabel={title}
    >
      {IS_ANDROID ? (
        <View className="px-6 pt-4 pb-4">
          <Text className="type-title-medium text-ink" accessibilityRole="header">
            {title}
          </Text>
        </View>
      ) : (
        <View className="h-[76px] flex-row items-center pl-4 pr-4">
          <Text
            className="flex-1 type-headline text-ink"
            accessibilityRole="header"
            numberOfLines={1}
          >
            {title}
          </Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
            hitSlop={4}
            className="size-11 rounded-full bg-surface-2 items-center justify-center active:opacity-70"
          >
            <X size={20} strokeWidth={2.25} color={ink2} />
          </Pressable>
        </View>
      )}

      <View className={gutter}>
        <View className="rounded-panel bg-surface px-4 py-4">
          <Text className="type-body text-ink">{message}</Text>
        </View>
        <View className="gap-3 mt-5 mb-4">
          <Button label={adLabel} onPress={onWatchAd} disabled={!canWatchAd || isAdLoading} />
          <Button variant="outline" label={t("aiLimit.manual")} onPress={onManualInput} />
        </View>
      </View>
    </Sheet>
  );
}
