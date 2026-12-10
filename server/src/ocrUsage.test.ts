import { expect, test } from "bun:test";
import { incrementDailyRequests, recordOcrUsage, utcDay } from "./ocrUsage";
import { loadCatalog } from "./presets";
import { createTestD1 } from "./testing/testD1";

// Task 4의 Attempt가 합쳐지기 전이라 사용량 집계에 필요한 칸만 구조로 맞춤
type Attempt = { inputTokens: number; cachedTokens: number; outputTokens: number; neurons: number };

test("utcDay uses UTC", () => {
  expect(utcDay(new Date("2026-12-08T23:30:00-05:00"))).toBe("2026-12-09");
});

test("incrementDailyRequests counts per day", async () => {
  const db = createTestD1();
  expect(await incrementDailyRequests(db, "2026-12-08", 1000)).toBe(1);
  expect(await incrementDailyRequests(db, "2026-12-08", 1000)).toBe(2);
  expect(await incrementDailyRequests(db, "2026-12-09", 1000)).toBe(1);
});

test("incrementDailyRequests stops at the limit without inflating the count", async () => {
  const db = createTestD1();
  expect(await incrementDailyRequests(db, "d", 2)).toBe(1);
  expect(await incrementDailyRequests(db, "d", 2)).toBe(2);
  // 상한에 닿은 뒤의 요청은 null이고 요청 수를 올리지 않음
  expect(await incrementDailyRequests(db, "d", 2)).toBeNull();
  expect(await incrementDailyRequests(db, "d", 2)).toBeNull();
  const row = await db.prepare("SELECT requests FROM ocr_usage WHERE day = ?").bind("d").first();
  expect(row).toEqual({ requests: 2 });
  // 같은 날 상한을 올리면 바로 다시 받음
  expect(await incrementDailyRequests(db, "d", 3)).toBe(3);
});

test("recordOcrUsage sums attempts", async () => {
  const db = createTestD1();
  await incrementDailyRequests(db, "d", 1000);
  const a = (result: string, n: number) => ({
    model: "m",
    result,
    ms: 1,
    inputTokens: n,
    cachedTokens: 1,
    outputTokens: 2,
    neurons: 0.5,
  });
  await recordOcrUsage(db, "d", "ok", [a("error", 0), a("ok", 100)] as Attempt[]);
  const row = await db.prepare("SELECT * FROM ocr_usage WHERE day = ?").bind("d").first();
  expect(row).toMatchObject({
    requests: 1,
    ok: 1,
    unreadable: 0,
    upstream_errors: 0,
    fallback_used: 1,
    input_tokens: 100,
    cached_tokens: 2,
    output_tokens: 4,
    neurons: 1,
  });
});

test("recordOcrUsage: 행이 없어도 만들고, 결과별 칸을 올림", async () => {
  const db = createTestD1();
  const one = [{ inputTokens: 1, cachedTokens: 0, outputTokens: 1, neurons: 0.25 }];
  await recordOcrUsage(db, "x", "unreadable", one);
  await recordOcrUsage(db, "x", "upstream", one);
  const row = await db.prepare("SELECT * FROM ocr_usage WHERE day = ?").bind("x").first();
  expect(row).toMatchObject({ unreadable: 1, upstream_errors: 1, fallback_used: 0, neurons: 0.5 });
});

test("test D1 has the preset seed", async () => {
  const db = createTestD1();
  expect((await loadCatalog(db)).services.some((s) => s.id === "netflix")).toBe(true);
});
