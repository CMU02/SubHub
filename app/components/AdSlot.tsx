// 광고 자리 (DESIGN.md "Ad Slot"): 노선 카드 아래, 카드 폭 전체의 surface-2 + 점선 테두리 안에
// 자리 폭에 맞춘 적응형 AdMob 배너를 둠. 광고를 요청할 수 없거나(동의 전) 불러오지 못하면 자리째 숨김
import { useEffect, useState } from "react";
import { type LayoutChangeEvent, Platform, View } from "react-native";
import { BannerAd, BannerAdSize, TestIds } from "react-native-google-mobile-ads";
import AdsConsentService from "../services/adsConsentService";

// 개발 중에는 테스트 광고 단위
const AD_UNIT_ID = __DEV__
  ? TestIds.BANNER
  : (Platform.select({
      ios: "ca-app-pub-8997458763895605/5156088323",
      android: "ca-app-pub-8997458763895605/3287316968",
    }) as string);

// 자리 폭을 꽉 채우는 크기가 플랫폼마다 달라 따로 고름
// - iOS: 인라인 적응형이 폭에 맞는 광고를 받음(대형 앵커는 320×50을 위아래 검은 띠와 함께 받음)
// - Android: 인라인 적응형은 320×100을 양옆 검은 띠와 함께 받고, 대형 앵커가 폭에 맞게 채움
//   (Android SDK는 일반 앵커 적응형을 지원 중단하고 대형 앵커로 옮김)
const BANNER_SIZE =
  Platform.OS === "ios"
    ? BannerAdSize.INLINE_ADAPTIVE_BANNER
    : BannerAdSize.LARGE_ANCHORED_ADAPTIVE_BANNER;
// 인라인 적응형이 노선 카드와 목록 사이에서 너무 커지지 않게 둔 높이 상한(앵커형에는 쓰이지 않음)
const MAX_BANNER_HEIGHT = 90;

interface AdSlotProps {
  className?: string;
}

export default function AdSlot({ className = "" }: AdSlotProps) {
  const [canRequestAds, setCanRequestAds] = useState(AdsConsentService.canRequestAds());
  const [failed, setFailed] = useState(false);
  // 테두리 안쪽 폭. 재어야 배너를 그 폭에 꽉 맞게 요청할 수 있음
  const [width, setWidth] = useState(0);

  // 동의(UMP) 완료 전에는 광고를 요청하지 않음
  useEffect(() => AdsConsentService.subscribe(setCanRequestAds), []);

  if (!canRequestAds || failed) return null;

  const onLayout = (event: LayoutChangeEvent) => {
    // onLayout 폭은 테두리(양쪽 1px)를 포함하므로 빼야 배너가 잘리지 않음
    const next = Math.floor(event.nativeEvent.layout.width) - 2;
    if (next > 0 && next !== width) setWidth(next);
  };

  return (
    <View
      onLayout={onLayout}
      className={`mx-4 min-h-[52px] rounded-panel bg-surface-2 border border-dashed border-outline items-center justify-center overflow-hidden ${className}`}
    >
      {width > 0 ? (
        <BannerAd
          // 폭이 바뀌면(회전 등) 새 크기로 다시 요청
          key={width}
          unitId={AD_UNIT_ID}
          size={BANNER_SIZE}
          width={width}
          maxHeight={MAX_BANNER_HEIGHT}
          onAdFailedToLoad={(error) => {
            if (__DEV__) console.log("[AdSlot] 광고 로드 실패:", error);
            setFailed(true);
          }}
        />
      ) : null}
    </View>
  );
}
