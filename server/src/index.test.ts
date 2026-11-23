import { expect, test } from "bun:test";
import app from "./index";

test("GET /health returns ok", async () => {
  const res = await app.request("/health");
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: "ok" });
});

test("unknown route returns 404", async () => {
  const res = await app.request("/nope");
  expect(res.status).toBe(404);
});
