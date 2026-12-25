// 광고를 요청할 때 함께 보내는 옵션 (docs/adr/app/0010). RN 모듈을 불러오지 않아 bun test로 확인함
import type { RequestOptions } from "react-native-google-mobile-ads";

/**
 * iOS: 추적 허용(ATT)을 묻지 않으므로, 사용자의 지난 행동을 쓰는 맞춤 광고를 요청하지 않음.
 *   App Store의 "앱이 수집하는 개인정보"에 추적하지 않는다고 답한 근거라, 바꾸면 그 답도 함께 바꿔야 함
 * Android: 그대로 두면 AdMob 설정과 사용자가 고른 동의(UMP)를 따름
 */
export const adRequestOptions = (os: string): RequestOptions =>
  os === "ios" ? { requestNonPersonalizedAdsOnly: true } : {};
