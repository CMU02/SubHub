// 비율(%) 계산. 반올림한 비율의 합이 항상 100이 되도록 최대잉여(largest remainder) 방식을 씀

/**
 * 값 목록을 합이 정확히 100인 정수 퍼센트로 바꿈.
 * 모두 내림한 뒤, 모자란 만큼을 소수점 이하가 큰 항목부터 1씩 더함.
 * 소수점 이하가 같으면 원래 값이 큰 항목, 그다음 앞선 항목이 먼저 받음.
 * 합이 0 이하면 모두 0.
 */
export const largestRemainderPercents = (values: readonly number[]): number[] => {
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0);
  if (total <= 0) return values.map(() => 0);

  const exact = values.map((v) => (Math.max(0, v) / total) * 100);
  const result = exact.map(Math.floor);
  let missing = 100 - result.reduce((sum, v) => sum + v, 0);

  const order = exact
    .map((v, i) => ({ i, rem: v - Math.floor(v), value: values[i] }))
    .sort((a, b) => b.rem - a.rem || b.value - a.value || a.i - b.i);

  for (const { i } of order) {
    if (missing <= 0) break;
    result[i] += 1;
    missing -= 1;
  }
  return result;
};

/** 순위 화면의 "누적 n%": 앞에서부터 반올림된 비율을 더한 값 (마지막은 항상 100) */
export const cumulativePercents = (percents: readonly number[]): number[] => {
  let running = 0;
  return percents.map((p) => (running += p));
};
