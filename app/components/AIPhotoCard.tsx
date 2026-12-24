// 설정의 AI 촬영 카드 (DESIGN.md Lists → AI photo card)
// "2회 남았어요" + "2/3" → 남은 횟수만큼 민트로 찬 칸 → "일주일마다 다시 3회가 생겨요"
// → 줄어들었을 때만 Secondary "광고 보고 1회 더 받기". 오늘 받을 수 있는 충전을 다 쓰면 막고 라벨로 이유를 알림
//   광고를 불러오는 중이면 막고 "광고를 불러오고 있어요" (AIPhotoLimitSheet와 같음)
// 보상은 촬영 1회뿐이며 게임 같은 보상 표현은 쓰지 않음 (DESIGN.md Do's and Don'ts)
import { Text, View } from "react-native";
import { useTranslation } from "../hooks/useTranslation";
import Button from "./Button";

interface AIPhotoCardProps {
  count: number;
  maxCount: number;
  /** 오늘 광고로 더 받을 수 있는 횟수 */
  refillsLeft: number;
  /** 보상형 광고를 불러오는 중 */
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
  const params = { count: String(count), max: String(maxCount) };
  const weekly = t("aiPhoto.weekly", params);
  const full = count >= maxCount;
  const canRefill = refillsLeft > 0;
  const a11y = [
    t("aiPhoto.countA11y", params),
    !full && canRefill ? t("aiPhoto.refillsA11y", { refills: String(refillsLeft) }) : null,
    weekly,
  ]
    .filter(Boolean)
    .join(". ");

  return (
    <View className="mx-4 px-4 pt-3.5 pb-4 rounded-panel bg-surface">
      <View accessible accessibilityLabel={a11y}>
        <View className="flex-row items-baseline gap-3">
          <Text className="type-headline text-ink flex-1">
            {t(count > 0 ? "aiPhoto.left" : "aiPhoto.noneLeft", params)}
          </Text>
          <Text className="type-callout text-ink-2">{t("aiPhoto.ratio", params)}</Text>
        </View>
        <View className="flex-row gap-1.5 mt-2">
          {Array.from({ length: maxCount }, (_, i) => (
            <View
              // biome-ignore lint/suspicious/noArrayIndexKey: 자리가 곧 횟수
              key={i}
              className={`flex-1 h-1.5 rounded-full ${i < count ? "bg-brand" : "bg-control-fill"}`}
            />
          ))}
        </View>
        <Text className="type-footnote text-ink-2 mt-2.5">{weekly}</Text>
      </View>
      {!full ? (
        <Button
          variant="secondary"
          label={t(
            !canRefill
              ? "aiPhoto.refillsDone"
              : isAdLoading
                ? "aiLimit.adLoading"
                : "aiPhoto.watchAdForOne",
          )}
          onPress={onWatchAd}
          disabled={!canRefill || isAdLoading}
          className="mt-3"
        />
      ) : null}
    </View>
  );
}
