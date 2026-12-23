// 구독이 하나도 없을 때의 홈: 안내와 추가 행동 두 개 (촬영 먼저, 직접 입력 다음)
import { Text, View } from "react-native";
import { useTranslation } from "../hooks/useTranslation";
import Button from "./Button";

interface HomeEmptyCardProps {
  onCapture: () => void;
  onManual: () => void;
}

export default function HomeEmptyCard({ onCapture, onManual }: HomeEmptyCardProps) {
  const { t } = useTranslation();
  return (
    <View className="mx-4 p-4 rounded-panel bg-surface">
      <Text className="type-headline text-ink">{t("home.blocks.emptyTitle")}</Text>
      <Text className="type-callout text-ink-2 mt-1">{t("home.blocks.emptySubtitle")}</Text>
      <View className="flex-row gap-2 mt-4">
        <Button className="flex-1" label={t("home.capture")} onPress={onCapture} />
        <Button className="flex-1" variant="outline" label={t("home.manual")} onPress={onManual} />
      </View>
    </View>
  );
}
