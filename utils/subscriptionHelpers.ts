/**
 * 결제 주기를 한글로 변환
 * @param cycle 결제 주기 (영문)
 * @returns 한글 결제 주기
 */
export const getBillingCycleText = (cycle: string): string => {
  const cycleMap: Record<string, string> = {
    monthly: "월간",
    yearly: "연간",
    weekly: "주간",
    daily: "일간",
  };
  return cycleMap[cycle.toLowerCase()] || cycle;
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
