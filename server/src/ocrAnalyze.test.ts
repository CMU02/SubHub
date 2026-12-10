import { expect, test } from "bun:test";
import type { PresetCatalog } from "@subhub/shared";
import { type AiRunner, analyzeWithFallback } from "./ocrAnalyze";
import { buildOcrInput } from "./ocrModels";

const catalog: PresetCatalog = { version: "1", services: [] };

// 테스트 예산은 실제 값보다 크게 줄임
const base = {
  catalog,
  prefix: "PREFIX",
  today: "2026-12-08",
  imageDataUrl: "data:image/png;base64,AAAA",
  budgets: { totalMs: 300, primaryMs: 100, minFallbackMs: 50 },
};

type Behavior = () => Promise<unknown>;

// 실제 Workers AI 응답 모양. 객체는 JSON 문자열로, 문자열은 그대로 content에 넣음
function ok(payload: unknown, usage?: Record<string, unknown>): Behavior {
  const content = typeof payload === "string" ? payload : JSON.stringify(payload);
  return async () => ({ choices: [{ message: { content } }], usage });
}

// ok()와 같은 응답 객체 (지연을 직접 거는 테스트용)
function okResponse(payload: unknown): unknown {
  return { choices: [{ message: { content: JSON.stringify(payload) } }] };
}

function throws(error: Error): Behavior {
  return async () => {
    throw error;
  };
}

// 끝나지 않는 호출
function hang(): Behavior {
  return () => new Promise(() => {});
}

// 모델 이름별로 응답을 정하고, 받은 입력을 기록하는 가짜 AI
function fakeAi(
  behaviors: Record<string, Behavior>,
  calls: { model: string; input: Record<string, unknown> }[] = [],
): AiRunner {
  return {
    run(model, input) {
      calls.push({ model, input });
      const behavior = behaviors[model];
      if (!behavior) throw new Error(`unexpected model ${model}`);
      return behavior();
    },
  };
}

test("first model ok: no fallback", async () => {
  const out = await analyzeWithFallback({
    ...base,
    ai: fakeAi({ A: ok({ serviceName: "Netflix", price: 17000 }) }),
    models: ["A", "B"],
  });
  expect(out.kind).toBe("ok");
  expect(out.attempts.map((a) => [a.model, a.result])).toEqual([["A", "ok"]]);
});

test("each failure kind falls back to the next model", async () => {
  for (const first of [
    throws(new Error("3021: rate limiting")),
    ok("not json"),
    ok({ currency: "KRW" }),
  ]) {
    const out = await analyzeWithFallback({
      ...base,
      ai: fakeAi({ A: first, B: ok({ price: 9900 }) }),
      models: ["A", "B"],
    });
    expect(out.kind).toBe("ok");
    expect(out.attempts).toHaveLength(2);
  }
});

test("primary timeout falls back within budget", async () => {
  const started = Date.now();
  const out = await analyzeWithFallback({
    ...base,
    ai: fakeAi({ A: hang(), B: ok({ price: 1 }) }),
    models: ["A", "B"],
  });
  expect(out.attempts.map((a) => a.result)).toEqual(["timeout", "ok"]);
  expect(Date.now() - started).toBeLessThan(300 + 50);
});

test("a hanging fallback is cut off at the total budget", async () => {
  const started = Date.now();
  const out = await analyzeWithFallback({
    ...base,
    ai: fakeAi({ A: hang(), B: hang() }),
    models: ["A", "B"],
  });
  const elapsed = Date.now() - started;
  expect(out.kind).toBe("upstream");
  expect(out.attempts.map((a) => a.result)).toEqual(["timeout", "timeout"]);
  // 대체 모델은 남은 시간만 받으므로 전체가 totalMs를 크게 넘지 않음
  expect(elapsed).toBeGreaterThanOrEqual(300 - 20);
  expect(elapsed).toBeLessThan(300 + 50);
});

test("all unreadable → unreadable, any other failure → upstream", async () => {
  const empty = ok({ currency: "KRW" });
  expect(
    (await analyzeWithFallback({ ...base, ai: fakeAi({ A: empty, B: empty }), models: ["A", "B"] }))
      .kind,
  ).toBe("unreadable");
  expect(
    (
      await analyzeWithFallback({
        ...base,
        ai: fakeAi({ A: empty, B: throws(new Error("x")) }),
        models: ["A", "B"],
      })
    ).kind,
  ).toBe("upstream");
  expect(
    (
      await analyzeWithFallback({
        ...base,
        ai: fakeAi({ A: ok("bad"), B: ok("bad") }),
        models: ["A", "B"],
      })
    ).kind,
  ).toBe("upstream");
});

test("skips fallback when too little time is left", async () => {
  const out = await analyzeWithFallback({
    ...base,
    budgets: { totalMs: 120, primaryMs: 100, minFallbackMs: 50 },
    ai: fakeAi({ A: hang(), B: ok({ price: 1 }) }),
    models: ["A", "B"],
  });
  expect(out.kind).toBe("upstream");
  expect(out.attempts).toHaveLength(1);
});

test("calls no model when the budget is already nearly spent", async () => {
  // 요청 앞단(제한 확인·업로드·D1)에서 시간을 다 쓴 경우. 끝까지 못 기다릴 호출로 비용을 쓰지 않음
  const calls: { model: string; input: Record<string, unknown> }[] = [];
  const out = await analyzeWithFallback({
    ...base,
    budgets: { totalMs: 40, primaryMs: 100, minFallbackMs: 50 },
    ai: fakeAi({ A: ok({ price: 1 }), B: ok({ price: 1 }) }, calls),
    models: ["A", "B"],
  });
  expect(calls).toEqual([]);
  expect(out).toEqual({ kind: "upstream", attempts: [] });
});

test("a single model is not capped at the primary budget", async () => {
  // 대체 모델이 없으면 기본 모델 상한(primaryMs)을 둘 이유가 없어 전체 예산을 줌
  const slow = (): Promise<unknown> =>
    new Promise((resolve) => setTimeout(() => resolve(okResponse({ price: 1 })), 120));
  const out = await analyzeWithFallback({
    ...base,
    budgets: { totalMs: 300, primaryMs: 50, minFallbackMs: 50 },
    ai: fakeAi({ A: slow }),
    models: ["A"],
  });
  expect(out.kind).toBe("ok");
  expect(out.attempts.map((a) => a.result)).toEqual(["ok"]);
});

test("the primary cap still applies when a fallback model exists", async () => {
  const slow = (): Promise<unknown> =>
    new Promise((resolve) => setTimeout(() => resolve(okResponse({ price: 1 })), 120));
  const out = await analyzeWithFallback({
    ...base,
    budgets: { totalMs: 300, primaryMs: 50, minFallbackMs: 50 },
    ai: fakeAi({ A: slow, B: ok({ price: 2 }) }),
    models: ["A", "B"],
  });
  expect(out.attempts.map((a) => [a.model, a.result])).toEqual([
    ["A", "timeout"],
    ["B", "ok"],
  ]);
});

test("records usage per attempt", async () => {
  const out = await analyzeWithFallback({
    ...base,
    ai: fakeAi({ A: ok({ price: 1 }, { prompt_tokens: 10, neurons: 2 }) }),
    models: ["A"],
  });
  expect(out.attempts[0]).toMatchObject({ inputTokens: 10, neurons: 2 });
});

test("timeout and error attempts record zero usage, invalid_json keeps it", async () => {
  const usage = { prompt_tokens: 10, completion_tokens: 3, neurons: 2 };
  const out = await analyzeWithFallback({
    ...base,
    ai: fakeAi({ A: hang(), B: throws(new Error("x")), C: ok("bad", usage) }),
    models: ["A", "B", "C"],
  });
  expect(out.attempts.map((a) => a.result)).toEqual(["timeout", "error", "invalid_json"]);
  const zero = { inputTokens: 0, cachedTokens: 0, outputTokens: 0, neurons: 0 };
  expect(out.attempts[0]).toMatchObject(zero);
  expect(out.attempts[1]).toMatchObject(zero);
  expect(out.attempts[2]).toMatchObject({ inputTokens: 10, outputTokens: 3, neurons: 2 });
});

test("a model that resolves null is invalid_json, not timeout", async () => {
  const out = await analyzeWithFallback({
    ...base,
    ai: fakeAi({ A: async () => null }),
    models: ["A"],
  });
  expect(out.kind).toBe("upstream");
  expect(out.attempts.map((a) => a.result)).toEqual(["invalid_json"]);
});

test("no models → upstream with no attempts", async () => {
  const out = await analyzeWithFallback({ ...base, ai: fakeAi({}), models: [] });
  expect(out.kind).toBe("upstream");
  expect(out.attempts).toEqual([]);
});

test("each model gets its own input", async () => {
  const calls: { model: string; input: Record<string, unknown> }[] = [];
  const A = "@cf/deepseek-ai/deepseek-v4.1-flash-1017";
  const B = "@cf/qwen/qwen3.8-27b";
  await analyzeWithFallback({
    ...base,
    ai: fakeAi({ [A]: throws(new Error("x")), [B]: ok({ price: 1 }) }, calls),
    models: [A, B],
  });
  const args = { prefix: base.prefix, today: base.today, imageDataUrl: base.imageDataUrl };
  expect(calls).toEqual([
    { model: A, input: buildOcrInput(A, args) },
    { model: B, input: buildOcrInput(B, args) },
  ]);
});

test("ok result is validated against the catalog", async () => {
  const out = await analyzeWithFallback({
    ...base,
    ai: fakeAi({ A: ok({ serviceName: " Netflix ", price: "17,000", presetServiceId: "nope" }) }),
    models: ["A"],
  });
  expect(out.kind).toBe("ok");
  if (out.kind !== "ok") return;
  expect(out.result).toMatchObject({ serviceName: "Netflix", price: 17000, preset: null });
});

test("ok result fills preset from the given catalog", async () => {
  const withNetflix: PresetCatalog = {
    version: "1",
    services: [
      {
        id: "netflix",
        names: { ko: "넷플릭스", en: "Netflix", ja: "ネットフリックス" },
        aliases: [],
        category: "streaming",
        color: "red",
        icon: "netflix",
        plans: [
          {
            id: "netflix-standard",
            names: { ko: "스탠다드", en: "Standard", ja: "スタンダード" },
            prices: { KRW: 13500 },
            isDefault: true,
          },
        ],
      },
    ],
  };
  const out = await analyzeWithFallback({
    ...base,
    catalog: withNetflix,
    ai: fakeAi({ A: ok({ presetServiceId: "netflix", presetPlanId: "netflix-standard" }) }),
    models: ["A"],
  });
  expect(out.kind).toBe("ok");
  if (out.kind !== "ok") return;
  expect(out.result.preset).toMatchObject({
    serviceId: "netflix",
    planId: "netflix-standard",
    planPrices: { KRW: 13500 },
  });
});

test("a timed-out model call is aborted through its signal", async () => {
  const signals: (AbortSignal | undefined)[] = [];
  const ai: AiRunner = {
    run(model, _input, options) {
      signals.push(options?.signal);
      if (model === "A") return new Promise(() => {}); // 끝나지 않음
      return Promise.resolve({ choices: [{ message: { content: '{"price": 1}' } }] });
    },
  };
  const out = await analyzeWithFallback({ ...base, ai, models: ["A", "B"] });
  expect(out.attempts.map((a) => a.result)).toEqual(["timeout", "ok"]);
  expect(signals[0]?.aborted).toBe(true);
  expect(signals[1]?.aborted).toBe(false);
});
