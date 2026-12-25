// 광고 자리 (DESIGN.md "Ad Slot"): 홈의 합계 바로 아래, 카드 폭 전체의 surface-2 안에
// 자리 폭에 맞춘 적응형 AdMob 배너를 둠. 광고를 요청할 수 없거나 불러오지 못하면 자리째 숨김
// - 동의를 확인하고 광고를 받는 동안에도 자리를 잡아 둠. 광고가 뒤늦게 끼어들어 아래 아이콘이 밀리면 광고를 잘못 누르게 됨
import { useEffect, useState } from "react";
import { type LayoutChangeEvent, Platform, View } from "react-native";
import { BannerAd, BannerAdSize, TestIds } from "react-native-google-mobile-ads";
import { adRequestOptions } from "../services/adRequest";
import AdsConsentService from "../services/adsConsentService";

// 개발 중에는 테스트 광고 단위
const AD_UNIT_ID = __DEV__
  ? TestIds.BANNER
  : (Platform.select({
      ios: "ca-app-pub-8997458763895605/5156088323",
      android: "ca-app-pub-8997458763895605/3287316968",
    }) as string);

// 배너가 다시 그려질 때 새로 요청하지 않도록 한 번만 만듦
const REQUEST_OPTIONS = adRequestOptions(Platform.OS);

// 높이가 60을 넘지 않는 배너. 크기 이름이 플랫폼마다 달리 풀려 따로 고름
// - iOS: 앵커 적응형. 폭을 채우고 높이가 늘 같음(폭 370에서 58). 인라인 적응형은 높이가 25~90으로 들쭉날쭉함.
//   SDK가 지원 중단(deprecated)으로 표시했으므로, SDK에서 빠지면 다시 고를 것
// - Android: 표준 배너 320×50. 라이브러리가 앵커 적응형을 모두 대형 앵커(116)로 바꿔 요청하고,
//   인라인 적응형은 높이를 60으로 묶어도 넓은 광고를 줄인 얇은 띠(24)가 자주 옴. 자리가 320보다 좁을 때만 인라인
const MAX_HEIGHT = 60;
const STANDARD_WIDTH = 320;
const bannerSize = (width: number): BannerAdSize =>
  Platform.OS === "ios"
    ? BannerAdSize.ANCHORED_ADAPTIVE_BANNER
    : width >= STANDARD_WIDTH
      ? BannerAdSize.BANNER
      : BannerAdSize.INLINE_ADAPTIVE_BANNER;

interface AdSlotProps {
  className?: string;
}

export default function AdSlot({ className = "" }: AdSlotProps) {
  const [canRequestAds, setCanRequestAds] = useState(AdsConsentService.canRequestAds());
  const [settled, setSettled] = useState(AdsConsentService.isSettled());
  const [failed, setFailed] = useState(false);
  // 자리 폭. 재어야 배너를 그 폭에 꽉 맞게 요청할 수 있음
  const [width, setWidth] = useState(0);

  // 동의(UMP) 완료 전에는 광고를 요청하지 않음
  useEffect(
    () =>
      AdsConsentService.subscribe((can) => {
        setCanRequestAds(can);
        setSettled(AdsConsentService.isSettled());
      }),
    [],
  );

  if (failed || (settled && !canRequestAds)) return null;

  const onLayout = (event: LayoutChangeEvent) => {
    const next = Math.floor(event.nativeEvent.layout.width);
    if (next > 0 && next !== width) setWidth(next);
  };

  return (
    <View
      onLayout={onLayout}
      className={`mx-4 min-h-[58px] rounded-panel bg-surface-2 items-center justify-center overflow-hidden ${className}`}
    >
      {canRequestAds && width > 0 ? (
        <BannerAd
          // 폭이 바뀌면(회전 등) 새 크기로 다시 요청
          key={width}
          unitId={AD_UNIT_ID}
          size={bannerSize(width)}
          width={width}
          maxHeight={MAX_HEIGHT}
          requestOptions={REQUEST_OPTIONS}
          onAdFailedToLoad={(error) => {
            if (__DEV__) console.log("[AdSlot] 광고 로드 실패:", error);
            setFailed(true);
          }}
        />
      ) : null}
    </View>
  );
}
