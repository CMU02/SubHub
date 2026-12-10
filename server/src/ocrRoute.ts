// POST /api/ocr: 사진 한 장을 Workers AI로 읽어 OcrResult로 돌려줌
// 처리 순서: IP 제한 → 이미지 검사 → 하루 상한 → AI 분석 → 사용량 집계·로그 한 줄
import type { OcrErrorCode, PresetCatalog } from "@subhub/shared";
import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { Bindings } from "./env";
import {
  type Attempt,
  analyzeWithFallback,
  OCR_MIN_FALLBACK_MS,
  OCR_PRIMARY_BUDGET_MS,
  OCR_TOTAL_BUDGET_MS,
} from "./ocrAnalyze";
import { detectImageType, type ImageMime, MAX_IMAGE_BYTES, toDataUrl } from "./ocrImage";
import { buildOcrPrefix } from "./ocrModels";
import { incrementDailyRequests, recordOcrUsage, utcDay } from "./ocrUsage";
import { loadCatalog } from "./presets";

// started: 요청을 받은 시각. 시간 예산과 로그의 ms를 여기서부터 셈
type Env = { Bindings: Bindings; Variables: { started: number } };

const ERROR_STATUS = {
  rate_limited: 429,
  invalid_image: 400,
  too_large: 413,
  daily_limit: 503,
  upstream: 502,
  unreadable: 422,
} as const satisfies Record<OcrErrorCode, number>;

// 인기 서비스 목록을 읽지 못하면 목록 없이 분석함 (preset은 항상 null)
const EMPTY_CATALOG: PresetCatalog = { version: "0", services: [] };

// 요청마다 한 줄. 이미지·읽은 내용·IP·User-Agent는 넣지 않음
function logRequest(outcome: "ok" | OcrErrorCode, started: number, attempts: Attempt[]): void {
  console.log(JSON.stringify({ route: "ocr", outcome, ms: Date.now() - started, attempts }));
}

// 요청 본문 상한: 이미지 한 장(MAX_IMAGE_BYTES)과 multipart 머리글 여유분.
// 본문 전체를 메모리로 읽는 parseBody 전에 막아, 큰 다른 필드로 이미지 크기 검사를 우회하거나 메모리를 채우지 못하게 함
const MAX_BODY_BYTES = MAX_IMAGE_BYTES + 64 * 1024;

function respondError(
  c: Context<Env>,
  code: OcrErrorCode,
  started: number,
  attempts: Attempt[] = [],
) {
  logRequest(code, started, attempts);
  return c.json({ error: code }, ERROR_STATUS[code]);
}

type ImageCheck = { bytes: Uint8Array; mime: ImageMime } | "invalid_image" | "too_large";

// multipart의 image 필드가 파일일 때만 받음. 크기를 먼저 보고, 그 뒤 앞 바이트로 형식을 판별함
async function readImage(c: Context<Env>): Promise<ImageCheck> {
  let body: Record<string, unknown>;
  try {
    body = await c.req.parseBody();
  } catch {
    return "invalid_image";
  }
  const image = body.image;
  if (!(image instanceof File)) return "invalid_image";
  if (image.size > MAX_IMAGE_BYTES) return "too_large";
  const bytes = new Uint8Array(await image.arrayBuffer());
  const mime = detectImageType(bytes);
  return mime ? { bytes, mime } : "invalid_image";
}

// 제한기 호출이 실패하면 통과시킴 (비용은 하루 상한이 막음)
async function isRateLimited(c: Context<Env>): Promise<boolean> {
  const key = c.req.header("cf-connecting-ip") ?? "unknown";
  try {
    const { success } = await c.env.OCR_LIMITER.limit({ key });
    return !success;
  } catch {
    return false;
  }
}

export const ocrRoute = new Hono<Env>()
  // 오류를 포함한 모든 응답을 어느 캐시에도 남기지 않음
  .use(async (c, next) => {
    await next();
    c.header("Cache-Control", "no-store");
  })
  .post(
    "/",
    // 1. IP별 제한 (본문을 읽기 전에)
    async (c, next) => {
      c.set("started", Date.now());
      if (await isRateLimited(c)) return respondError(c, "rate_limited", c.get("started"));
      await next();
    },
    // 2. 본문 크기 (Content-Length가 없으면 읽는 동안 셈)
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) => respondError(c, "too_large", c.get("started")),
    }),
    async (c) => {
      const started = c.get("started");
      const fail = (code: OcrErrorCode, attempts: Attempt[] = []) =>
        respondError(c, code, started, attempts);

      const image = await readImage(c);
      if (typeof image === "string") return fail(image);

      // 설정 확인은 D1보다 먼저: 상한이 1 이상의 정수가 아니거나 모델이 없으면 집계하지 않고 막음
      const limit = Number(c.env.OCR_DAILY_LIMIT);
      if (!Number.isInteger(limit) || limit < 1) return fail("daily_limit");
      const models = (c.env.OCR_MODELS ?? "")
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean);
      if (models.length === 0) return fail("upstream");

      // AI를 부르기 전에 오늘 요청 수를 올림. 상한이면 올리지 않고 막음.
      // 집계가 실패하면 상한을 지킬 수 없으므로 막음. 같은 UTC 날짜를 집계 키와 프롬프트의 오늘 날짜에 함께 씀
      const day = utcDay(new Date());
      let counted: number | null;
      try {
        counted = await incrementDailyRequests(c.env.DB, day, limit);
      } catch {
        return fail("upstream");
      }
      if (counted === null) return fail("daily_limit");

      const catalog = await loadCatalog(c.env.DB).catch(() => EMPTY_CATALOG);
      const outcome = await analyzeWithFallback({
        ai: c.env.AI,
        models,
        catalog,
        prefix: buildOcrPrefix(catalog),
        today: day,
        imageDataUrl: toDataUrl(image.bytes, image.mime),
        // 전체 예산은 요청을 받은 때부터 셈. 제한 확인·이미지 읽기·D1에 쓴 시간을 빼서
        // 응답이 앱의 30초 제한을 넘지 않게 함 (남은 시간이 너무 적으면 모델을 부르지 않음)
        budgets: {
          totalMs: OCR_TOTAL_BUDGET_MS - (Date.now() - started),
          primaryMs: OCR_PRIMARY_BUDGET_MS,
          minFallbackMs: OCR_MIN_FALLBACK_MS,
        },
      });

      // 응답 전에 집계함. 실패해도 응답은 그대로
      await recordOcrUsage(c.env.DB, day, outcome.kind, outcome.attempts).catch(() => undefined);

      if (outcome.kind !== "ok") return fail(outcome.kind, outcome.attempts);
      logRequest("ok", started, outcome.attempts);
      return c.json(outcome.result, 200);
    },
  );
