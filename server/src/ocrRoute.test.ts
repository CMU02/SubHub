import { afterEach, beforeEach, expect, setSystemTime, spyOn, test } from "bun:test";
import type { Bindings } from "./env";
import app from "./index";
import { type AiRunner, OCR_TOTAL_BUDGET_MS } from "./ocrAnalyze";
import { MAX_IMAGE_BYTES } from "./ocrImage";
import { incrementDailyRequests, utcDay } from "./ocrUsage";
import { createTestD1 } from "./testing/testD1";

const M1 = "@cf/deepseek-ai/deepseek-v4.1-flash-1017";
const M2 = "@cf/qwen/qwen3.8-27b";

type Behavior = () => Promise<unknown>;
type FakeAi = AiRunner & { calls: string[] };

// 실제 Workers AI 응답 모양 (content는 JSON 문자열)
function ok(payload: Record<string, unknown>): Behavior {
  return async () => ({ choices: [{ message: { content: JSON.stringify(payload) } }] });
}

function throws(): Behavior {
  return async () => {
    throw new Error("3021: rate limiting");
  };
}

// 모델 이름별로 응답을 정하고, 불린 모델을 기록하는 가짜 AI
function fakeAi(behaviors: Record<string, Behavior>): FakeAi {
  const calls: string[] = [];
  return {
    calls,
    run(model) {
      calls.push(model);
      const behavior = behaviors[model];
      if (!behavior) throw new Error(`unexpected model ${model}`);
      return behavior();
    },
  };
}

type FakeLimiter = RateLimit & { keys: string[] };

function limiter(success: boolean): FakeLimiter {
  const keys: string[] = [];
  return {
    keys,
    async limit({ key }) {
      keys.push(key);
      return { success };
    },
  };
}

const deny = () => limiter(false);

// 모든 쿼리가 실패하는 D1
function brokenD1(): D1Database {
  return {
    prepare() {
      throw new Error("D1 unavailable");
    },
    async batch() {
      throw new Error("D1 unavailable");
    },
  } as unknown as D1Database;
}

// batch()만 실패하는 D1 (loadCatalog만 실패하고 사용량 집계는 동작)
function batchFailingD1(db: D1Database): D1Database {
  return {
    prepare: (sql: string) => db.prepare(sql),
    async batch() {
      throw new Error("batch failed");
    },
  } as unknown as D1Database;
}

function env(opts: {
  ai?: AiRunner;
  limiter?: RateLimit;
  dailyLimit?: string;
  db?: D1Database;
  models?: string;
}): Bindings {
  return {
    DB: opts.db ?? createTestD1(),
    AI: opts.ai ?? fakeAi({}),
    OCR_LIMITER: opts.limiter ?? limiter(true),
    OCR_MODELS: opts.models ?? `${M1},${M2}`,
    OCR_DAILY_LIMIT: opts.dailyLimit ?? "1000",
  };
}

function bytesFile(bytes: Uint8Array, name: string, type: string): File {
  return new File([bytes], name, { type });
}

const jpeg = () =>
  bytesFile(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]), "a.jpg", "image/jpeg");
const gif = () => bytesFile(new TextEncoder().encode("GIF89a......"), "a.gif", "image/gif");

function bigJpeg(size: number): File {
  const bytes = new Uint8Array(size);
  bytes.set([0xff, 0xd8, 0xff, 0xe0]);
  return bytesFile(bytes, "big.jpg", "image/jpeg");
}

async function post(file: File | null, e: Bindings): Promise<Response> {
  const form = new FormData();
  if (file) form.append("image", file);
  return app.request(
    "/api/ocr",
    { method: "POST", body: form, headers: { "cf-connecting-ip": "1.2.3.4" } },
    e,
  );
}

// 테스트 중 console.log를 모아 둠 (출력도 막음)
let logLines: string[] = [];
let logSpy: ReturnType<typeof spyOn> | undefined;

beforeEach(() => {
  logLines = [];
  logSpy = spyOn(console, "log").mockImplementation((...args: unknown[]) => {
    logLines.push(args.map(String).join(" "));
  });
});

afterEach(() => {
  logSpy?.mockRestore();
  setSystemTime(); // 시계를 바꾼 테스트가 있으면 되돌림
});

const captureConsoleLog = () => logLines;

test("200 returns OcrResult with preset and no-store", async () => {
  const res = await post(
    jpeg(),
    env({
      ai: fakeAi({
        [M1]: ok({
          serviceName: "넷플릭스",
          price: 17000,
          currency: "KRW",
          billingCycle: "monthly",
          paymentDate: "2027-01-05",
          category: "streaming",
          presetServiceId: "netflix",
          presetPlanId: "netflix-premium",
        }),
      }),
    }),
  );
  expect(res.status).toBe(200);
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(await res.json()).toMatchObject({
    price: 17000,
    preset: { serviceId: "netflix", planPrices: { KRW: 17000 } },
  });
});

test("order of checks: rate limit → image → daily cap → AI", async () => {
  const ai = fakeAi({});
  expect((await post(jpeg(), env({ ai, limiter: deny() }))).status).toBe(429);
  expect((await post(gif(), env({ ai }))).status).toBe(400);
  expect((await post(null, env({ ai }))).status).toBe(400); // image 필드 없음
  expect((await post(bigJpeg(MAX_IMAGE_BYTES + 1), env({ ai }))).status).toBe(413);
  const capped = env({ ai, dailyLimit: "1" });
  await incrementDailyRequests(capped.DB, utcDay(new Date()), 1);
  const res = await post(jpeg(), capped);
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ error: "daily_limit" });
  expect(ai.calls).toHaveLength(0);
});

// 앞 단계에서 막히면 뒤 단계(이미지 검사·하루 상한 집계)로 가지 않는지 확인
const usageRows = (db: D1Database) =>
  db.prepare("SELECT requests FROM ocr_usage").all<{ requests: number }>();

test("rate limit is checked before the image and the daily count", async () => {
  // 형식이 틀린 이미지 + 망가진 D1이어도 제한에 걸리면 429
  expect((await post(gif(), env({ limiter: deny(), db: brokenD1() }))).status).toBe(429);
  // 제한에 걸린 요청은 오늘 요청 수를 올리지 않음
  const e = env({ limiter: deny() });
  expect((await post(jpeg(), e)).status).toBe(429);
  expect((await usageRows(e.DB)).results).toEqual([]);
});

test("the image is checked before the daily count", async () => {
  // 망가진 D1이어도 이미지가 틀리면 400·413 (집계보다 먼저 막음)
  expect((await post(gif(), env({ db: brokenD1() }))).status).toBe(400);
  expect((await post(bigJpeg(MAX_IMAGE_BYTES + 1), env({ db: brokenD1() }))).status).toBe(413);

  // 상한에 걸린 날에도 틀린 이미지는 400이고, 요청 수는 그대로
  const capped = env({ dailyLimit: "1" });
  await incrementDailyRequests(capped.DB, utcDay(new Date()), 1);
  expect((await post(gif(), capped)).status).toBe(400);
  expect((await post(bigJpeg(MAX_IMAGE_BYTES + 1), capped)).status).toBe(413);
  expect((await usageRows(capped.DB)).results).toEqual([{ requests: 1 }]);

  // 틀린 이미지는 ocr_usage에 행을 만들지 않음
  const fresh = env({});
  expect((await post(null, fresh)).status).toBe(400);
  expect((await usageRows(fresh.DB)).results).toEqual([]);
});

test("error bodies use codes and every response is no-store", async () => {
  const cases: Array<[Promise<Response>, number, string]> = [
    [post(jpeg(), env({ limiter: deny() })), 429, "rate_limited"],
    [post(gif(), env({})), 400, "invalid_image"],
    [post(bytesFile(new Uint8Array(0), "e.jpg", "image/jpeg"), env({})), 400, "invalid_image"],
    [post(bigJpeg(MAX_IMAGE_BYTES + 1), env({})), 413, "too_large"],
  ];
  for (const [pending, status, error] of cases) {
    const res = await pending;
    expect(res.status).toBe(status);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({ error });
  }
});

test("an image of exactly MAX_IMAGE_BYTES is accepted", async () => {
  const res = await post(bigJpeg(MAX_IMAGE_BYTES), env({ ai: fakeAi({ [M1]: ok({ price: 1 }) }) }));
  expect(res.status).toBe(200);
});

test("rate limit is keyed by cf-connecting-ip, and a limiter error lets the request through", async () => {
  const l = limiter(true);
  await post(jpeg(), env({ limiter: l, ai: fakeAi({ [M1]: ok({ price: 1 }) }) }));
  expect(l.keys).toEqual(["1.2.3.4"]);

  const failing: RateLimit = {
    async limit() {
      throw new Error("limiter down");
    },
  };
  const res = await post(jpeg(), env({ limiter: failing, ai: fakeAi({ [M1]: ok({ price: 1 }) }) }));
  expect(res.status).toBe(200);
});

test("D1 failure blocks before AI with 502", async () => {
  const ai = fakeAi({});
  const res = await post(jpeg(), env({ ai, db: brokenD1() }));
  expect(res.status).toBe(502);
  expect(await res.json()).toEqual({ error: "upstream" });
  expect(ai.calls).toHaveLength(0);
});

test("fallback and failure codes", async () => {
  expect(
    (await post(jpeg(), env({ ai: fakeAi({ [M1]: throws(), [M2]: ok({ price: 1 }) }) }))).status,
  ).toBe(200);
  const unreadable = await post(jpeg(), env({ ai: fakeAi({ [M1]: ok({}), [M2]: ok({}) }) }));
  expect(unreadable.status).toBe(422);
  expect(await unreadable.json()).toEqual({ error: "unreadable" });
  const upstream = await post(jpeg(), env({ ai: fakeAi({ [M1]: throws(), [M2]: throws() }) }));
  expect(upstream.status).toBe(502);
  expect(await upstream.json()).toEqual({ error: "upstream" });
});

test("catalog failure still analyzes without presets", async () => {
  // batch()만 예외를 던지는 D1 (loadCatalog만 실패, 사용량 집계는 동작)
  const res = await post(
    jpeg(),
    env({
      db: batchFailingD1(createTestD1()),
      ai: fakeAi({
        [M1]: ok({ serviceName: "Netflix", price: 17000, presetServiceId: "netflix" }),
      }),
    }),
  );
  expect(res.status).toBe(200);
  expect(((await res.json()) as { preset: unknown }).preset).toBeNull();
});

test("log line has no content or IP, usage is recorded", async () => {
  const lines = captureConsoleLog();
  const e = env({ ai: fakeAi({ [M1]: ok({ serviceName: "SecretName", price: 4321 }) }) });
  await post(jpeg(), e);
  const line = lines.join("\n");
  expect(line).not.toContain("SecretName");
  expect(line).not.toContain("4321");
  expect(line).not.toContain("1.2.3.4");
  expect(lines).toHaveLength(1);
  expect(JSON.parse(lines.at(-1) ?? "null")).toMatchObject({
    route: "ocr",
    outcome: "ok",
    attempts: [{ model: M1, result: "ok" }],
  });
  expect(await e.DB.prepare("SELECT ok, requests FROM ocr_usage").first()).toEqual({
    ok: 1,
    requests: 1,
  });
});

test("failures before AI log one line with just the outcome", async () => {
  const lines = captureConsoleLog();
  await post(jpeg(), env({ limiter: deny() }));
  expect(lines).toHaveLength(1);
  const entry = JSON.parse(lines[0] ?? "null");
  expect(entry).toMatchObject({ route: "ocr", outcome: "rate_limited", attempts: [] });
  expect(typeof entry.ms).toBe("number");
});

test("usage recording failure does not change the response", async () => {
  const db = createTestD1();
  // 요청 수 증가(RETURNING이 있는 쿼리)는 통과시키고, 결과 집계 쿼리만 실패시킴
  const flaky = {
    prepare(sql: string) {
      if (sql.includes("ocr_usage") && !sql.includes("RETURNING")) {
        throw new Error("write failed");
      }
      return db.prepare(sql);
    },
    batch: (stmts: D1PreparedStatement[]) => db.batch(stmts),
  } as unknown as D1Database;
  const res = await post(jpeg(), env({ db: flaky, ai: fakeAi({ [M1]: ok({ price: 1 }) }) }));
  expect(res.status).toBe(200);
});

test("a non-numeric daily limit blocks before AI", async () => {
  const ai = fakeAi({});
  const res = await post(jpeg(), env({ ai, dailyLimit: "abc" }));
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ error: "daily_limit" });
  expect(ai.calls).toHaveLength(0);
});

test("other methods on /api/ocr are also no-store", async () => {
  const res = await app.request("/api/ocr", { method: "GET" }, env({}));
  expect(res.status).toBe(404);
  expect(res.headers.get("Cache-Control")).toBe("no-store");
});

test("the time budget counts from when the request arrived", async () => {
  // 제한 확인·업로드·D1에서 예산을 거의 다 쓴 요청: 앱의 30초 제한을 넘길 AI 호출을 하지 않음
  // (bun의 setSystemTime은 Date.now를 그 시각에 고정함)
  const slowLimiter: RateLimit = {
    async limit() {
      setSystemTime(new Date(Date.now() + OCR_TOTAL_BUDGET_MS - 100));
      return { success: true };
    },
  };
  const ai = fakeAi({ [M1]: ok({ price: 1 }), [M2]: ok({ price: 1 }) });
  const e = env({ ai, limiter: slowLimiter });
  const res = await post(jpeg(), e);
  expect(res.status).toBe(502);
  expect(await res.json()).toEqual({ error: "upstream" });
  expect(ai.calls).toEqual([]);
  // 모델을 부르지 않은 요청도 요청 수와 서버 오류로 집계됨
  expect(await e.DB.prepare("SELECT requests, upstream_errors FROM ocr_usage").first()).toEqual({
    requests: 1,
    upstream_errors: 1,
  });
});

// 아래는 검토에서 지적된 경계 확인

test("a PNG image is accepted and sent to the model as a PNG data URL", async () => {
  const urls: string[] = [];
  const ai: AiRunner = {
    async run(_model, input) {
      urls.push(JSON.stringify(input));
      return { choices: [{ message: { content: JSON.stringify({ price: 1 }) } }] };
    },
  };
  const png = bytesFile(
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]),
    "a.png",
    "image/png",
  );
  const res = await post(png, env({ ai }));
  expect(res.status).toBe(200);
  expect(urls).toHaveLength(1);
  expect(urls[0]).toContain("data:image/png;base64,");
});

test("422, 502 and 503 responses are also no-store", async () => {
  const capped = env({ dailyLimit: "0" });
  const cases: Array<[Promise<Response>, number]> = [
    [post(jpeg(), env({ ai: fakeAi({ [M1]: ok({}), [M2]: ok({}) }) })), 422],
    [post(jpeg(), env({ ai: fakeAi({ [M1]: throws(), [M2]: throws() }) })), 502],
    [post(jpeg(), env({ db: brokenD1() })), 502],
    [post(jpeg(), capped), 503],
  ];
  for (const [pending, status] of cases) {
    const res = await pending;
    expect(res.status).toBe(status);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  }
});

test("without cf-connecting-ip the limiter key is 'unknown'", async () => {
  const l = limiter(true);
  const form = new FormData();
  form.append("image", jpeg());
  const res = await app.request(
    "/api/ocr",
    { method: "POST", body: form },
    env({ limiter: l, ai: fakeAi({ [M1]: ok({ price: 1 }) }) }),
  );
  expect(res.status).toBe(200);
  expect(l.keys).toEqual(["unknown"]);
});

test("a broken multipart body or a string image field is 400 invalid_image", async () => {
  const broken = await app.request(
    "/api/ocr",
    {
      method: "POST",
      body: "--x\r\nnot really multipart",
      headers: { "content-type": "multipart/form-data; boundary=zzz" },
    },
    env({}),
  );
  expect(broken.status).toBe(400);
  expect(await broken.json()).toEqual({ error: "invalid_image" });

  const form = new FormData();
  form.append("image", "data:image/jpeg;base64,/9j/");
  const text = await app.request("/api/ocr", { method: "POST", body: form }, env({}));
  expect(text.status).toBe(400);
  expect(await text.json()).toEqual({ error: "invalid_image" });
});

test("the log line does not include the User-Agent", async () => {
  const lines = captureConsoleLog();
  const form = new FormData();
  form.append("image", jpeg());
  await app.request(
    "/api/ocr",
    {
      method: "POST",
      body: form,
      headers: { "cf-connecting-ip": "1.2.3.4", "user-agent": "SubHub-UA-Marker/1.0" },
    },
    env({ ai: fakeAi({ [M1]: ok({ price: 1 }) }) }),
  );
  expect(lines).toHaveLength(1);
  expect(lines.join("\n")).not.toContain("SubHub-UA-Marker");
});

test("a body far larger than one image is refused with 413 before it is parsed", async () => {
  const ai = fakeAi({});
  const e = env({ ai });
  // 작은 정상 이미지에 큰 다른 필드를 붙여도 이미지 크기 검사를 우회하지 못함
  const form = new FormData();
  form.append("image", jpeg());
  form.append("padding", new File([new Uint8Array(MAX_IMAGE_BYTES * 2)], "pad.bin"));
  const res = await app.request(
    "/api/ocr",
    { method: "POST", body: form, headers: { "cf-connecting-ip": "1.2.3.4" } },
    e,
  );
  expect(res.status).toBe(413);
  expect(await res.json()).toEqual({ error: "too_large" });
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(ai.calls).toHaveLength(0);
  expect((await usageRows(e.DB)).results).toEqual([]);
});

test("requests over the daily limit do not raise the stored count", async () => {
  const e = env({ dailyLimit: "1", ai: fakeAi({ [M1]: ok({ price: 1 }) }) });
  expect((await post(jpeg(), e)).status).toBe(200);
  expect((await post(jpeg(), e)).status).toBe(503);
  expect((await post(jpeg(), e)).status).toBe(503);
  expect((await usageRows(e.DB)).results).toEqual([{ requests: 1 }]);
});

test("a zero or broken daily limit blocks before touching D1", async () => {
  for (const dailyLimit of ["0", "abc", "-5"]) {
    const ai = fakeAi({});
    const e = env({ ai, dailyLimit });
    const res = await post(jpeg(), e);
    expect(res.status).toBe(503);
    expect(ai.calls).toHaveLength(0);
    expect((await usageRows(e.DB)).results).toEqual([]);
  }
});

test("missing or empty OCR_MODELS answers 502 JSON before counting", async () => {
  for (const models of ["", " , ", undefined as unknown as string]) {
    const e = { ...env({}), OCR_MODELS: models };
    const res = await post(jpeg(), e);
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "upstream" });
    expect((await usageRows(e.DB)).results).toEqual([]);
  }
});
