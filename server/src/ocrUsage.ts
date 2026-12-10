// OCR 하루 사용량: UTC 날짜 키, 요청 수 증가, 결과 집계
// Task 4의 Attempt[]가 그대로 들어오도록 필요한 칸만 구조로 받음
type UsageAttempt = {
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  neurons: number;
};

export type OcrOutcome = "ok" | "unreadable" | "upstream";

// 결과별로 올릴 칸. 이름을 고정 목록에서만 골라 SQL에 넣음
const OUTCOME_COLUMN: Record<OcrOutcome, string> = {
  ok: "ok",
  unreadable: "unreadable",
  upstream: "upstream_errors",
};

/** UTC 기준 "YYYY-MM-DD" */
export function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/**
 * 오늘 요청 수가 limit보다 적을 때만 1 올리고, 올린 뒤의 값을 돌려줌. 이미 limit이면 null (올리지 않음).
 * 상한에 걸린 요청이 수를 부풀리지 않아서, 같은 날 상한을 올리면 바로 다시 받을 수 있음.
 * limit은 1 이상이어야 함 (라우트가 먼저 확인)
 */
export async function incrementDailyRequests(
  db: D1Database,
  day: string,
  limit: number,
): Promise<number | null> {
  const row = await db
    .prepare(
      "INSERT INTO ocr_usage (day, requests) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET requests = requests + 1 WHERE requests < ?2 RETURNING requests",
    )
    .bind(day, limit)
    .first<{ requests: number }>();
  return row ? row.requests : null;
}

/** 결과 칸 하나를 올리고, 시도가 2개 이상이면 fallback_used도 올리며, 토큰·뉴런은 시도 합계를 더함 */
export async function recordOcrUsage(
  db: D1Database,
  day: string,
  outcome: OcrOutcome,
  attempts: ReadonlyArray<UsageAttempt>,
): Promise<void> {
  const column = OUTCOME_COLUMN[outcome];
  const sum = (pick: (a: UsageAttempt) => number) => attempts.reduce((n, a) => n + pick(a), 0);
  await db
    .prepare(
      `INSERT INTO ocr_usage (day, ${column}, fallback_used, input_tokens, cached_tokens, output_tokens, neurons)
       VALUES (?, 1, ?, ?, ?, ?, ?)
       ON CONFLICT(day) DO UPDATE SET
         ${column} = ${column} + 1,
         fallback_used = fallback_used + excluded.fallback_used,
         input_tokens = input_tokens + excluded.input_tokens,
         cached_tokens = cached_tokens + excluded.cached_tokens,
         output_tokens = output_tokens + excluded.output_tokens,
         neurons = neurons + excluded.neurons`,
    )
    .bind(
      day,
      attempts.length >= 2 ? 1 : 0,
      sum((a) => a.inputTokens),
      sum((a) => a.cachedTokens),
      sum((a) => a.outputTokens),
      sum((a) => a.neurons),
    )
    .run();
}
