import { Hono } from "hono";
import type { Bindings } from "./env";
import { ocrRoute } from "./ocrRoute";
import { loadCatalog } from "./presets";

// 인기 서비스 목록은 자주 바뀌지 않으므로 1시간 동안 캐시함.
// workers.dev에서는 wrangler.jsonc의 Workers Cache가 이 헤더를 보고 Worker를 실행하지 않고 돌려줌
const PRESETS_CACHE_CONTROL = "public, max-age=3600";

// Cache API(caches.default)는 커스텀 도메인·라우트에서만 저장·조회됨. workers.dev에서는 아무 효과가 없고
// bun test에는 caches가 없음. 캐시는 덤이라 접근이 실패하면 캐시 없이 처리함
function defaultCache(): Cache | undefined {
  try {
    return typeof caches !== "undefined" ? caches.default : undefined;
  } catch {
    return undefined;
  }
}

// 캐시 조회가 실패하면 놓친 것으로 보고 D1에서 읽게 함
async function matchCache(cache: Cache, key: Request): Promise<Response | undefined> {
  try {
    return await cache.match(key);
  } catch {
    return undefined;
  }
}

const app = new Hono<{ Bindings: Bindings }>()
  .get("/health", (c) => c.json({ status: "ok" }))
  // 요청 매개변수 없음. 요청을 기록하거나 저장하지 않음
  .get("/api/presets", async (c) => {
    const cache = defaultCache();
    // 매개변수가 없는 라우트이므로 쿼리 문자열은 키에서 뺌 (쿼리를 바꿔 캐시를 우회하지 못하게).
    // Workers Cache 키에는 쿼리 문자열이 들어가므로 이 보장은 Cache API가 동작하는 커스텀 도메인에서만 성립함
    const keyUrl = new URL(c.req.url);
    keyUrl.search = "";
    const cacheKey = new Request(keyUrl.toString());
    if (cache) {
      const hit = await matchCache(cache, cacheKey);
      if (hit) return hit;
    }

    // 503은 D1에서 읽지 못했을 때만 돌려줌
    const catalog = await loadCatalog(c.env.DB).catch(() => null);
    // 장애 응답은 어느 캐시에도 남기지 않음
    if (!catalog) return c.json({ error: "unavailable" }, 503, { "Cache-Control": "no-store" });

    const res = c.json(catalog, 200, { "Cache-Control": PRESETS_CACHE_CONTROL });
    if (cache) {
      try {
        // 저장 실패는 응답에 영향을 주지 않음
        c.executionCtx.waitUntil(cache.put(cacheKey, res.clone()).catch(() => undefined));
      } catch {
        // executionCtx가 없으면 저장하지 않고 응답만 돌려줌
      }
    }
    return res;
  })
  .route("/api/ocr", ocrRoute);

export type AppType = typeof app;
export default app;
