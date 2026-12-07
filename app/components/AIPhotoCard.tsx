// 설정의 AI 촬영 카드 (DESIGN.md Lists → AI photo card, Figma settings / settings-ai1)
// surface 카드, panel 모서리, 16 안쪽 여백
// - 모두 남음: brand-ink circle-check + "AI 촬영 3회 모두 남아 있어요"(Headline ink)
// - 줄어듦: "AI 촬영 1/3"(Headline ink) + " · 오늘 남은 충전 3회"(Callout ink-2)
//   그 아래 Secondary "광고 보고 1회 더 받기". 오늘 받을 수 있는 충전을 다 쓰면 막음 (라벨은 그대로, ink-2로 읽힘)
//   광고를 불러오는 중이면 막고 라벨을 "광고를 불러오고 있어요"로 바꿈 (AIPhotoLimitSheet와 같음)
// - 아래 줄: "일주일마다 다시 3회가 생겨요"(Footnote ink-2)
// 보상은 촬영 1회뿐이며 게임 같은 보상 표현은 쓰지 않음 (PRODUCT.md)

import { CircleCheck } from "lucide-react-native";
import { Text, View } from "react-native";
import { useTranslation } from "../hooks/useTranslation";
import Button from "./Button";
import { useTokenColors } from "./useTokenColors";

interface AIPhotoCardProps {
  count: number;
  maxCount: number;
  /** 오늘 광고로 더 받을 수 있는 횟수 */
  refillsLeft: number;
  /** 보상형 광고를 불러오는 중 (불러오는 동안은 막고 라벨로 알림, AIPhotoLimitSheet와 같음) */
  isAdLoading?: boolean;
  onWatchAd: () => void;
}

export default function AIPhotoCard({
  count,
  maxCount,
  refillsLeft,
  isAdLoading = false,
  onWatchAd,
}: AIPhotoCardProps) {
  const { t } = useTranslation();
  const { brandInk } = useTokenColors();
  const max = String(maxCount);
  const full = count >= maxCount;
  const weekly = t("aiPhoto.weekly", { max });

  if (full) {
    const title = t("aiPhoto.allLeft", { max });
    return (
      <View
        className="mx-4 p-4 rounded-panel bg-surface"
        accessible
        accessibilityLabel={`${title}. ${weekly}`}
      >
        <View className="flex-row items-center gap-2">
          <CircleCheck size={20} strokeWidth={2} color={brandInk} />
          {/* flex-1: Android에서 테마가 바뀌어 다시 그릴 때 마지막 단어가 잘리지 않게 (SectionHeader 참고) */}
          <Text className="type-headline text-ink flex-1">{title}</Text>
        </View>
        <Text className="type-footnote text-ink-2 mt-1">{weekly}</Text>
      </View>
    );
  }

  const canRefill = refillsLeft > 0;
  return (
    <View className="mx-4 p-4 rounded-panel bg-surface">
      <View
        accessible
        accessibilityLabel={`${t("aiPhoto.countA11y", {
          count: String(count),
          max,
          refills: String(refillsLeft),
        })}. ${weekly}`}
      >
        <Text className="type-headline text-ink">
          {t("aiPhoto.countLine", { count: String(count), max })}
          <Text className="type-callout text-ink-2">
            {" · "}
            {t("aiPhoto.refillsLeft", { count: String(refillsLeft) })}
          </Text>
        </Text>
        <Text className="type-footnote text-ink-2 mt-1">{weekly}</Text>
      </View>
      <Button
        variant="secondary"
        label={canRefill && isAdLoading ? t("aiLimit.adLoading") : t("aiPhoto.watchAdForOne")}
        onPress={onWatchAd}
        disabled={!canRefill || isAdLoading}
        accessibilityHint={canRefill ? undefined : t("aiPhoto.refillsDoneHint")}
        className="mt-3"
      />
    </View>
  );
}
