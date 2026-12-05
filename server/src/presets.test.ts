import { afterEach, expect, test } from "bun:test";
import app from "./index";
import { loadCatalog, type PlanRow, type ServiceRow, toCatalog } from "./presets";

// 기본값이 채워진 서비스 행
function svc(over: Partial<ServiceRow> = {}): ServiceRow {
  return {
    id: "svc",
    name_ko: "이름",
    name_en: "Name",
    name_ja: null,
    aliases: "",
    category: "streaming",
    color: "#FF3B30",
    icon: "play",
    sort_order: 0,
    ...over,
  };
}

// 기본값이 채워진 요금제 행
function plan(over: Partial<PlanRow> = {}): PlanRow {
  return {
    id: "plan",
    service_id: "svc",
    name_ko: "이름",
    name_en: null,
    name_ja: null,
    price_krw: 13500,
    price_usd: 9.99,
    price_jpy: 1490,
    is_default: 0,
    sort_order: 0,
    ...over,
  };
}

type FakeData = { version: string | null; services: ServiceRow[]; plans: PlanRow[] };

// D1의 prepare(sql)과 batch([...])만 흉내 냄. 실행한 SQL을 sqls에, batch 호출마다 문장 수를 batches에 모아 둠
// 세 쿼리를 한 스냅샷으로 읽어야 하므로 문장을 따로 all()/first()로 실행하면 실패하게 함
function fakeDb(data: FakeData, sqls: string[] = [], batches: number[] = []): D1Database {
  const resultOf = (sql: string) => {
    if (/FROM services/i.test(sql)) return { results: data.services };
    if (/FROM plans/i.test(sql)) return { results: data.plans };
    if (/FROM meta/i.test(sql))
      return { results: data.version === null ? [] : [{ value: data.version }] };
    throw new Error(`예상하지 못한 쿼리: ${sql}`);
  };
  const outsideBatch = () => Promise.reject(new Error("batch 밖에서 쿼리를 실행함"));
  const db = {
    prepare(sql: string) {
      sqls.push(sql);
      return { sql, all: outsideBatch, first: outsideBatch, run: outsideBatch };
    },
    async batch(stmts: { sql: string }[]) {
      batches.push(stmts.length);
      return stmts.map((st) => resultOf(st.sql));
    },
  };
  return db as unknown as D1Database;
}

// 모든 쿼리가 실패하는 D1
function brokenDb(): D1Database {
  const fail = () => Promise.reject(new Error("D1 down"));
  const db = {
    prepare() {
      return { all: fail, first: fail, run: fail };
    },
    batch: fail,
  };
  return db as unknown as D1Database;
}

// bun test에는 Cache API가 없으므로 caches.default를 Map으로 흉내 냄. put한 키의 URL을 keys에 모아 둠
function fakeCache(keys: string[] = []) {
  const store = new Map<string, Response>();
  return {
    async match(req: Request) {
      return store.get(req.url)?.clone();
    },
    async put(req: Request, res: Response) {
      keys.push(req.url);
      store.set(req.url, res);
    },
  };
}

// globalThis.caches를 바꿔 끼움. afterEach에서 지움
function installCaches(storage: unknown) {
  Object.defineProperty(globalThis, "caches", { value: storage, configurable: true });
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "caches");
});

// waitUntil로 넘긴 작업을 모아 두는 ExecutionContext
function fakeCtx() {
  const pending: Promise<unknown>[] = [];
  const ctx = {
    waitUntil: (p: Promise<unknown>) => {
      pending.push(p);
    },
    passThroughOnException: () => {},
    props: {},
  };
  return { ctx: ctx as unknown as ExecutionContext, settle: () => Promise.all(pending) };
}

test("toCatalog: 서비스·요금제를 sort_order로 정렬하고 NULL 가격·이름을 뺌", () => {
  const c = toCatalog(
    "v1",
    [
      svc({ id: "b", sort_order: 2 }),
      svc({ id: "a", sort_order: 1, name_en: null, aliases: "netflix, 넷플 " }),
    ],
    [
      plan({ id: "a2", service_id: "a", sort_order: 2, price_usd: null }),
      plan({ id: "a1", service_id: "a", sort_order: 1, is_default: 1 }),
      plan({ id: "b1", service_id: "b" }),
    ],
  );
  expect(c.version).toBe("v1");
  expect(c.services.map((s) => s.id)).toEqual(["a", "b"]);
  expect(c.services[0].names).toEqual({ ko: "이름" }); // en/ja NULL이면 키가 없음
  expect(c.services[1].names).toEqual({ ko: "이름", en: "Name" });
  expect(c.services[0].aliases).toEqual(["netflix", "넷플"]); // 쉼표로 나누고 공백·빈 값 제거
  expect(c.services[1].aliases).toEqual([]);
  expect(c.services[0].plans.map((p) => p.id)).toEqual(["a1", "a2"]);
  expect(c.services[0].plans[0].isDefault).toBe(true);
  expect(c.services[0].plans[1].isDefault).toBe(false);
  expect(c.services[0].plans[0].prices).toEqual({ KRW: 13500, USD: 9.99, JPY: 1490 });
  expect(c.services[0].plans[1].prices).toEqual({ KRW: 13500, JPY: 1490 }); // USD NULL은 키 없음
  expect(c.services[1].plans.map((p) => p.id)).toEqual(["b1"]);
});

test("toCatalog: sort_order가 같으면 id 순서로 정렬함 (D1 행 순서에 기대지 않음)", () => {
  const c = toCatalog(
    "v1",
    [svc({ id: "c" }), svc({ id: "a" }), svc({ id: "b" })],
    [
      plan({ id: "c1", service_id: "c" }),
      plan({ id: "a2", service_id: "a" }),
      plan({ id: "a1", service_id: "a" }),
      plan({ id: "b1", service_id: "b" }),
    ],
  );
  expect(c.services.map((s) => s.id)).toEqual(["a", "b", "c"]);
  expect(c.services[0].plans.map((p) => p.id)).toEqual(["a1", "a2"]);
});

test("toCatalog: 서비스 칸(분류·색·아이콘)을 그대로 옮김", () => {
  const c = toCatalog(
    "v1",
    [svc({ id: "a", category: "music", color: "#34C759", icon: "music" })],
    [plan({ id: "a1", service_id: "a", name_en: "Basic", name_ja: "ベーシック" })],
  );
  expect(c.services[0]).toMatchObject({ category: "music", color: "#34C759", icon: "music" });
  expect(c.services[0].plans[0].names).toEqual({ ko: "이름", en: "Basic", ja: "ベーシック" });
});

test("toCatalog: 요금제가 없는 서비스는 뺌", () => {
  const c = toCatalog("v1", [svc({ id: "a" })], []);
  expect(c.services).toEqual([]);
});

test("loadCatalog: 세 쿼리를 batch 하나로 묶어 한 스냅샷에서 읽음", async () => {
  const batches: number[] = [];
  const c = await loadCatalog(
    fakeDb(
      { version: "v3", services: [svc({ id: "a" })], plans: [plan({ id: "a1", service_id: "a" })] },
      [],
      batches,
    ),
  );
  expect(batches).toEqual([3]); // 서비스·요금제·meta를 한 트랜잭션으로 읽음
  expect(c.version).toBe("v3");
  expect(c.services.map((s) => s.id)).toEqual(["a"]);
});

test("loadCatalog: meta에 version이 없으면 0", async () => {
  const c = await loadCatalog(
    fakeDb({
      version: null,
      services: [svc({ id: "a" })],
      plans: [plan({ id: "a1", service_id: "a" })],
    }),
  );
  expect(c.version).toBe("0");
});

test("loadCatalog: 활성 서비스만 조회하고 meta.version을 담음", async () => {
  const sqls: string[] = [];
  const c = await loadCatalog(
    fakeDb(
      { version: "v2", services: [svc({ id: "a" })], plans: [plan({ id: "a1", service_id: "a" })] },
      sqls,
    ),
  );
  expect(c.version).toBe("v2");
  expect(c.services.map((s) => s.id)).toEqual(["a"]);
  expect(sqls.find((s) => /FROM services/i.test(s))).toMatch(/WHERE active = 1/i);
});

test("GET /api/presets: 카탈로그 JSON과 Cache-Control", async () => {
  const res = await app.request(
    "/api/presets",
    {},
    {
      DB: fakeDb({
        version: "v1",
        services: [svc({ id: "a" })],
        plans: [plan({ id: "a1", service_id: "a" })],
      }),
    },
  );
  expect(res.status).toBe(200);
  expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600");
  const body = (await res.json()) as { version: string; services: { id: string }[] };
  expect(body.version).toBe("v1");
  expect(body.services.map((s) => s.id)).toEqual(["a"]);
});

test("GET /api/presets: D1 오류면 503", async () => {
  const res = await app.request("/api/presets", {}, { DB: brokenDb() });
  expect(res.status).toBe(503);
  // Workers Cache가 장애 응답을 저장하지 않게 함
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(await res.json()).toEqual({ error: "unavailable" });
});

test("GET /api/presets: 쿼리 문자열은 캐시 키에서 빼서 쿼리를 바꿔도 캐시를 씀", async () => {
  const keys: string[] = [];
  installCaches({ default: fakeCache(keys) });
  const sqls: string[] = [];
  const env = {
    DB: fakeDb(
      { version: "v1", services: [svc({ id: "a" })], plans: [plan({ id: "a1", service_id: "a" })] },
      sqls,
    ),
  };

  const first = fakeCtx();
  const res1 = await app.request("/api/presets?x=1", {}, env, first.ctx);
  expect(res1.status).toBe(200);
  await first.settle();
  expect(keys).toEqual(["http://localhost/api/presets"]);
  const queried = sqls.length;

  const second = fakeCtx();
  const res2 = await app.request("/api/presets?x=2", {}, env, second.ctx);
  expect(res2.status).toBe(200);
  expect(((await res2.json()) as { version: string }).version).toBe("v1");
  expect(sqls.length).toBe(queried); // 캐시에서 돌려주어 D1을 다시 읽지 않음
});

// D1은 정상이고 데이터가 하나 있는 환경
function okEnv() {
  return {
    DB: fakeDb({
      version: "v1",
      services: [svc({ id: "a" })],
      plans: [plan({ id: "a1", service_id: "a" })],
    }),
  };
}

test("GET /api/presets: cache.match가 실패해도 D1에서 읽어 200", async () => {
  installCaches({
    default: {
      match: () => Promise.reject(new Error("cache down")),
      put: () => Promise.reject(new Error("cache down")),
    },
  });
  const { ctx, settle } = fakeCtx();
  const res = await app.request("/api/presets", {}, okEnv(), ctx);
  expect(res.status).toBe(200);
  expect(((await res.json()) as { version: string }).version).toBe("v1");
  await settle(); // put 실패가 waitUntil 밖으로 새지 않음
});

test("GET /api/presets: caches.default 접근이 실패해도 D1에서 읽어 200", async () => {
  installCaches({
    get default(): never {
      throw new Error("no default cache");
    },
  });
  const { ctx } = fakeCtx();
  const res = await app.request("/api/presets", {}, okEnv(), ctx);
  expect(res.status).toBe(200);
  expect(((await res.json()) as { version: string }).version).toBe("v1");
});
