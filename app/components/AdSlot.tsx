// 광고 자리 (DESIGN.md "Ad Slot"): 홈의 합계 바로 아래, 카드 폭 전체의 surface-2 안에
// 자리 폭에 맞춘 적응형 AdMob 배너를 둠. 광고를 요청할 수 없거나 불러오지 못하면 자리째 숨김
// - 동의를 확인하고 광고를 받는 동안에도 자리를 잡아 둠. 광고가 뒤늦게 끼어들어 아래 아이콘이 밀리면 광고를 잘못 누르게 됨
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
// - iOS: 앵커 적응형은 높이가 늘 같고(폭 370에서 58) 광고가 폭을 채움.
//   인라인 적응형은 높이가 광고마다 25~90으로 달라 얇은 띠로 보일 때가 있고, 대형 앵커(116)는 작은 광고에 위아래 검은 띠가 큼.
//   SDK가 지원 중단(deprecated)으로 표시했으므로, SDK에서 빠지면 대형 앵커로 옮길 것
// - Android: 인라인 적응형은 320×100을 양옆 검은 띠와 함께 받고, 대형 앵커가 폭에 맞게 채움
//   (Android SDK는 일반 앵커 적응형을 지원 중단하고 대형 앵커로 옮김)
const BANNER_SIZE =
  Platform.OS === "ios"
    ? BannerAdSize.ANCHORED_ADAPTIVE_BANNER
    : BannerAdSize.LARGE_ANCHORED_ADAPTIVE_BANNER;

// 배너가 뜨기 전에 잡아 둘 높이. 위 크기로 휴대폰 폭에서 받는 배너 높이
const RESERVED = Platform.OS === "ios" ? "min-h-[58px]" : "min-h-[116px]";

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
      className={`mx-4 ${RESERVED} rounded-panel bg-surface-2 items-center justify-center overflow-hidden ${className}`}
    >
      {canRequestAds && width > 0 ? (
        <BannerAd
          // 폭이 바뀌면(회전 등) 새 크기로 다시 요청
          key={width}
          unitId={AD_UNIT_ID}
          size={BANNER_SIZE}
          width={width}
          onAdFailedToLoad={(error) => {
            if (__DEV__) console.log("[AdSlot] 광고 로드 실패:", error);
            setFailed(true);
          }}
        />
      ) : null}
    </View>
  );
}
