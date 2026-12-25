import { describe, expect, test } from "bun:test";
import { adRequestOptions } from "../adRequest";

describe("adRequestOptions", () => {
  test("iOS는 추적 허용을 묻지 않으므로 맞춤이 아닌 광고만 요청함", () => {
    expect(adRequestOptions("ios").requestNonPersonalizedAdsOnly).toBe(true);
  });

  test("Android는 AdMob 설정과 사용자의 동의를 따름", () => {
    expect(adRequestOptions("android").requestNonPersonalizedAdsOnly).toBeUndefined();
  });
});
