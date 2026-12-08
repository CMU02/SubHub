// 테스트용 D1: bun:sqlite 메모리 DB에 migrations/*.sql을 이름 순서로 적용함
// prepare().bind().first()/all()/run()과 batch()만 지원
import { Database, type SQLQueryBindings } from "bun:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MIGRATIONS_DIR = join(import.meta.dir, "../../migrations");

export function createTestD1(): D1Database {
  const sqlite = new Database(":memory:");
  for (const file of readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    sqlite.exec(readFileSync(join(MIGRATIONS_DIR, file), "utf8"));
  }

  // 실제 D1처럼 bind()는 값을 묶은 새 문장을 돌려줌(원래 문장은 그대로)
  const statement = (sql: string, params: SQLQueryBindings[]) => {
    const stmt = {
      bind(...values: SQLQueryBindings[]) {
        return statement(sql, values);
      },
      async first() {
        return sqlite.query(sql).get(...params) ?? null;
      },
      async all() {
        return { results: sqlite.query(sql).all(...params), success: true, meta: {} };
      },
      async run() {
        sqlite.query(sql).run(...params);
        return { results: [], success: true, meta: {} };
      },
    };
    return stmt;
  };

  const db = {
    prepare: (sql: string) => statement(sql, []),
    async batch(statements: Array<{ all(): Promise<unknown> }>) {
      return Promise.all(statements.map((s) => s.all()));
    },
  };
  return db as unknown as D1Database;
}
