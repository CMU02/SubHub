/**
 * 결제 주기의 번역 키를 반환
 * @param cycle 결제 주기 (영문)
 * @returns 번역 키
 */
export const getBillingCycleKey = (cycle: string): string => {
  const normalizedCycle = cycle.toLowerCase();
  const validCycles = ["monthly", "yearly", "weekly", "daily"];

  if (validCycles.includes(normalizedCycle)) {
    return `subscriptionDetails.cycleOptions.${normalizedCycle}`;
  }

  // 유효하지 않은 주기는 원본 반환
  return cycle;
};

/**
 * Supabase Storage URL에서 이미지 경로 추출
 * @param imageUrl 이미지 전체 URL
 * @returns 추출된 경로 또는 null
 */
export const extractImagePath = (imageUrl: string): string | null => {
  const urlParts = imageUrl.split("/subscription_images/");
  if (urlParts.length > 1) {
    return urlParts[1];
  }
  return null;
};
