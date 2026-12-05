import { Hono } from "hono";
import { loadCatalog } from "./presets";

type Bindings = { DB: D1Database };

// 인기 서비스 목록은 자주 바뀌지 않으므로 1시간 동안 캐시함
const PRESETS_CACHE_CONTROL = "public, max-age=3600";

const app = new Hono<{ Bindings: Bindings }>()
  .get("/health", (c) => c.json({ status: "ok" }))
  // 요청 매개변수 없음. 요청을 기록하거나 저장하지 않음
  .get("/api/presets", async (c) => {
    try {
      // Workers에서만 Cache API가 있음 (bun test에는 없음)
      const cache = typeof caches !== "undefined" ? caches.default : undefined;
      const cacheKey = new Request(c.req.url);
      if (cache) {
        const hit = await cache.match(cacheKey);
        if (hit) return hit;
      }

      const catalog = await loadCatalog(c.env.DB);
      const res = c.json(catalog, 200, { "Cache-Control": PRESETS_CACHE_CONTROL });
      if (cache) c.executionCtx.waitUntil(cache.put(cacheKey, res.clone()));
      return res;
    } catch {
      return c.json({ error: "unavailable" }, 503);
    }
  });

export type AppType = typeof app;
export default app;
