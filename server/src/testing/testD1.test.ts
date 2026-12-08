import { expect, test } from "bun:test";
import { createTestD1 } from "./testD1";

// 가짜 D1이 실제 D1과 같은 모양을 돌려주는지 확인함

test("bind()는 새 문장을 돌려주어 같은 문장을 다른 값으로 여러 번 묶을 수 있음", async () => {
  const db = createTestD1();
  const stmt = db.prepare("SELECT ? AS v");
  const a = stmt.bind(1);
  const b = stmt.bind(2);
  expect(await a.first()).toEqual({ v: 1 });
  expect(await b.first()).toEqual({ v: 2 });
  const [ra, rb] = await db.batch([a, b]);
  expect(ra?.results).toEqual([{ v: 1 }]);
  expect(rb?.results).toEqual([{ v: 2 }]);
});

test("first(칸이름)은 그 칸의 값만 돌려줌", async () => {
  const db = createTestD1();
  const stmt = db.prepare("SELECT ? AS v, 'x' AS w").bind(7);
  expect(await stmt.first<number>("v")).toBe(7);
  expect(await stmt.first()).toEqual({ v: 7, w: "x" });
});

test("first(칸이름)은 행이 없으면 null, 없는 칸이면 오류", async () => {
  const db = createTestD1();
  expect(await db.prepare("SELECT 1 AS v WHERE 0").first("v")).toBeNull();
  await expect(db.prepare("SELECT 1 AS v").first("nope")).rejects.toThrow();
});
