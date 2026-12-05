import { Hono } from "hono";
import { loadCatalog } from "./presets";

type Bindings = { DB: D1Database };

// 인기 서비스 목록은 자주 바뀌지 않으므로 1시간 동안 캐시함
const PRESETS_CACHE_CONTROL = "public, max-age=3600";

// Workers에서만 Cache API가 있음 (bun test에는 없음). 캐시는 덤이라 접근이 실패하면 캐시 없이 처리함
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
    // 매개변수가 없는 라우트이므로 쿼리 문자열은 키에서 뺌 (쿼리를 바꿔 캐시를 우회하지 못하게)
    const keyUrl = new URL(c.req.url);
    keyUrl.search = "";
    const cacheKey = new Request(keyUrl.toString());
    if (cache) {
      const hit = await matchCache(cache, cacheKey);
      if (hit) return hit;
    }

    // 503은 D1에서 읽지 못했을 때만 돌려줌
    const catalog = await loadCatalog(c.env.DB).catch(() => null);
    if (!catalog) return c.json({ error: "unavailable" }, 503);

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
  });

export type AppType = typeof app;
export default app;
