import { useState } from "react";
import { View, Platform } from "react-native";
import styled from "styled-components";
import {
  BannerAd,
  BannerAdSize,
  TestIds,
} from "react-native-google-mobile-ads";

const BannerContainer = styled(View)`
  width: 100%;
  align-items: center;
  justify-content: center;
`;

interface AdBannerProps {
  size?: BannerAdSize;
}

// 테스트 광고 단위 ID (개발 중)
// 프로덕션에서는 실제 AdMob 광고 단위 ID로 교체해야 합니다
const adUnitId = __DEV__
  ? TestIds.BANNER
  : Platform.select({
      ios: "ca-app-pub-8997458763895605~5482008497", // iOS 배너 광고 단위 ID로 교체
      android: "ca-app-pub-8997458763895605/3287316968",
    }) || TestIds.BANNER;

export default function AdBanner({
  size = BannerAdSize.ANCHORED_ADAPTIVE_BANNER,
}: AdBannerProps) {
  const [adLoaded, setAdLoaded] = useState(false);

  return (
    <BannerContainer style={{ height: adLoaded ? "auto" : 0 }}>
      <BannerAd
        unitId={adUnitId}
        size={size}
        requestOptions={{
          requestNonPersonalizedAdsOnly: false,
        }}
        onAdLoaded={() => {
          setAdLoaded(true);
          // console.log("[AdBanner] 광고 로드 완료");
        }}
        onAdFailedToLoad={(error) => {
          console.log("[AdBanner] 광고 로드 실패:", error);
          setAdLoaded(false);
        }}
      />
    </BannerContainer>
  );
}
