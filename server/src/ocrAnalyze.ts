// OCR 분석 흐름: 모델 목록 순서대로 시도하고, 실패하면 남은 시간 안에서 다음 모델로 넘어감
import type { OcrResult, PresetCatalog } from "@subhub/shared";
import { type AttemptUsage, buildOcrInput, extractContent, extractUsage } from "./ocrModels";
import { isMeaningful, parseModelJson, toOcrResult } from "./ocrResult";

/** Workers AI 바인딩에서 쓰는 부분만 */
export type AiRunner = {
  run(
    model: string,
    input: Record<string, unknown>,
    options?: { signal?: AbortSignal },
  ): Promise<unknown>;
};

export type AttemptResult = "ok" | "unreadable" | "invalid_json" | "error" | "timeout";

/** 모델 호출 한 번의 결과·걸린 시간·사용량 */
export type Attempt = { model: string; result: AttemptResult; ms: number } & AttemptUsage;

export type AnalyzeOutcome =
  | { kind: "ok"; result: OcrResult; attempts: Attempt[] }
  | { kind: "unreadable"; attempts: Attempt[] } // 모든 시도가 unreadable
  | { kind: "upstream"; attempts: Attempt[] }; // 그 밖의 실패

/** 요청 하나에서 모델 호출에 쓰는 전체 시간. 라우트는 요청을 받은 뒤 지난 시간을 빼고 넘김 */
export const OCR_TOTAL_BUDGET_MS = 25000;
/** 기본(첫) 모델에 주는 시간 (대체 모델이 있을 때만) */
export const OCR_PRIMARY_BUDGET_MS = 10000;
/** 남은 시간이 이보다 적으면 모델을 부르지 않음 (끝까지 못 기다릴 호출로 비용을 쓰지 않게) */
export const OCR_MIN_FALLBACK_MS = 3000;

const NO_USAGE: AttemptUsage = { inputTokens: 0, cachedTokens: 0, outputTokens: 0, neurons: 0 };

// 시간 초과 표시. 모델이 null·undefined를 돌려줘도 시간 초과와 섞이지 않게 고유 값으로 둠
const TIMED_OUT = Symbol("timeout");

type Settled = { kind: "value"; value: unknown } | { kind: "error" } | { kind: "timeout" };

// 호출을 limitMs까지만 기다림. 시간이 지나면 signal로 호출을 끊어(추론 비용을 아낌) 늦게 온 응답·예외는 버림
async function runWithin(
  ai: AiRunner,
  model: string,
  input: Record<string, unknown>,
  limitMs: number,
): Promise<Settled> {
  let resolveTimeout: (value: typeof TIMED_OUT) => void = () => {};
  const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
    resolveTimeout = resolve;
  });
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
    resolveTimeout(TIMED_OUT);
  }, limitMs);
  // ai.run이 동기로 예외를 던져도 거부된 Promise가 되게 async 함수 안에서 부름
  const call = (async () => ai.run(model, input, { signal: controller.signal }))();
  // 시간 초과 뒤에 거부되어도 처리되지 않은 거부가 남지 않게 함
  call.catch(() => {});
  try {
    const value = await Promise.race([call, timeout]);
    return value === TIMED_OUT ? { kind: "timeout" } : { kind: "value", value };
  } catch {
    return { kind: "error" };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 모델 목록 순서대로 분석을 시도함.
 * 첫 모델은 min(primaryMs, 남은 시간), 다음 모델부터는 남은 시간 전부를 받음.
 * 모델이 하나뿐이면 첫 모델도 남은 시간 전부를 받음 (기다려 줄 대체 모델이 없으므로).
 * 남은 시간이 minFallbackMs 미만이면 그 모델(첫 모델 포함)을 부르지 않음.
 * 모든 시도가 unreadable이면 unreadable, 그 밖의 실패는 upstream
 */
export async function analyzeWithFallback(args: {
  ai: AiRunner;
  models: string[];
  catalog: PresetCatalog;
  prefix: string;
  today: string;
  imageDataUrl: string;
  budgets?: { totalMs: number; primaryMs: number; minFallbackMs: number };
}): Promise<AnalyzeOutcome> {
  const budgets = args.budgets ?? {
    totalMs: OCR_TOTAL_BUDGET_MS,
    primaryMs: OCR_PRIMARY_BUDGET_MS,
    minFallbackMs: OCR_MIN_FALLBACK_MS,
  };
  const started = Date.now();
  const attempts: Attempt[] = [];

  for (const [index, model] of args.models.entries()) {
    const remaining = budgets.totalMs - (Date.now() - started);
    if (remaining < budgets.minFallbackMs) break;
    const hasFallback = args.models.length > 1;
    const limitMs = index === 0 && hasFallback ? Math.min(budgets.primaryMs, remaining) : remaining;

    const input = buildOcrInput(model, {
      prefix: args.prefix,
      today: args.today,
      imageDataUrl: args.imageDataUrl,
    });
    const attemptStarted = Date.now();
    // 대체 모델은 앞 모델이 실패했을 때만 부르므로 차례대로 기다림
    const settled = await runWithin(args.ai, model, input, limitMs);
    const ms = Date.now() - attemptStarted;

    if (settled.kind !== "value") {
      attempts.push({ model, result: settled.kind, ms, ...NO_USAGE });
      continue;
    }

    const usage = extractUsage(settled.value);
    const raw = parseModelJson(extractContent(settled.value));
    if (raw === null) {
      attempts.push({ model, result: "invalid_json", ms, ...usage });
      continue;
    }
    const result = toOcrResult(raw, args.catalog);
    if (!isMeaningful(result)) {
      attempts.push({ model, result: "unreadable", ms, ...usage });
      continue;
    }
    attempts.push({ model, result: "ok", ms, ...usage });
    return { kind: "ok", result, attempts };
  }

  const allUnreadable = attempts.length > 0 && attempts.every((a) => a.result === "unreadable");
  return { kind: allUnreadable ? "unreadable" : "upstream", attempts };
}
