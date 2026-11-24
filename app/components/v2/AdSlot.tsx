// 광고 자리 (DESIGN.md "Ad Slot"): 노선 카드 아래, 카드 폭 전체의 surface-2 + 점선 테두리 안에
// 320×50 AdMob 배너를 가운데 둠. 광고를 요청할 수 없거나(동의 전) 불러오지 못하면 자리째 숨김
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { BannerAd, BannerAdSize, TestIds } from "react-native-google-mobile-ads";
import AdsConsentService from "../../services/adsConsentService";

// 개발 중에는 테스트 광고 단위
const AD_UNIT_ID = __DEV__
  ? TestIds.BANNER
  : (Platform.select({
      ios: "ca-app-pub-8997458763895605/5156088323",
      android: "ca-app-pub-8997458763895605/3287316968",
    }) as string);

interface AdSlotProps {
  className?: string;
}

export default function AdSlot({ className = "" }: AdSlotProps) {
  const [canRequestAds, setCanRequestAds] = useState(AdsConsentService.canRequestAds());
  const [failed, setFailed] = useState(false);

  // 동의(UMP) 완료 전에는 광고를 요청하지 않음
  useEffect(() => AdsConsentService.subscribe(setCanRequestAds), []);

  if (!canRequestAds || failed) return null;

  return (
    <View
      className={`mx-4 h-[52px] rounded-panel bg-surface-2 border border-dashed border-outline items-center justify-center overflow-hidden ${className}`}
    >
      <BannerAd
        unitId={AD_UNIT_ID}
        size={BannerAdSize.BANNER}
        onAdFailedToLoad={(error) => {
          if (__DEV__) console.log("[AdSlot] 광고 로드 실패:", error);
          setFailed(true);
        }}
      />
    </View>
  );
}
