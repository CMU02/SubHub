import { expect, test } from "bun:test";
import { cumulativePercents, largestRemainderPercents } from "../shares";

test("디자인 샘플: 구독별 35/18/17/15/10/5, 누적 35/53/70/85/95/100", () => {
  const p = largestRemainderPercents([29000, 14900, 13500, 11990, 7890, 4400]);
  expect(p).toEqual([35, 18, 17, 15, 10, 5]);
  expect(cumulativePercents(p)).toEqual([35, 53, 70, 85, 95, 100]);
});

test("디자인 샘플: 카테고리별 35/35/15/10/5", () => {
  // 생산성 29,000 / 스트리밍 28,400 / 음악 11,990 / 쇼핑 7,890 / 저장공간 4,400
  expect(largestRemainderPercents([29000, 28400, 11990, 7890, 4400])).toEqual([35, 35, 15, 10, 5]);
});

test("합은 항상 100", () => {
  for (const v of [[1, 1, 1], [1, 2, 3, 4, 5, 6, 7], [0.1, 0.2, 99.7], [5]]) {
    expect(largestRemainderPercents(v).reduce((a, b) => a + b, 0)).toBe(100);
  }
});

test("합이 0이면 모두 0", () => {
  expect(largestRemainderPercents([0, 0])).toEqual([0, 0]);
  expect(largestRemainderPercents([])).toEqual([]);
});
