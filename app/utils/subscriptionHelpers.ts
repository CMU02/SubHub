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
