import { describe, expect, test } from "bun:test";
import { fetchPresetCatalog, PRESET_API_BASE_URL, type PresetFetch } from "../presetApi";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("인기 서비스 목록 받아오기", () => {
  test("성공: 파싱한 카탈로그", async () => {
    const fetchImpl: PresetFetch = async () => json({ version: "v", services: [] });
    expect(await fetchPresetCatalog({ fetchImpl })).toEqual({ version: "v", services: [] });
  });

  test("요청에 매개변수·본문·헤더가 없음", async () => {
    let calledUrl: unknown;
    let calledInit: RequestInit | undefined;
    const fetchImpl: PresetFetch = async (url, init) => {
      calledUrl = url;
      calledInit = init;
      return json({ version: "v", services: [] });
    };
    await fetchPresetCatalog({ fetchImpl });
    expect(calledUrl).toBe(`${PRESET_API_BASE_URL}/api/presets`);
    expect(calledInit?.body).toBeUndefined();
    expect(calledInit?.headers).toBeUndefined();
    expect(calledInit?.method ?? "GET").toBe("GET");
  });

  test("500이면 null", async () => {
    const fetchImpl: PresetFetch = async () => json({ version: "v", services: [] }, 500);
    expect(await fetchPresetCatalog({ fetchImpl })).toBeNull();
  });

  test("모양이 틀리면 null", async () => {
    const fetchImpl: PresetFetch = async () => json({ foo: 1 });
    expect(await fetchPresetCatalog({ fetchImpl })).toBeNull();
  });

  test("JSON이 아니면 null", async () => {
    const fetchImpl: PresetFetch = async () => new Response("<html>", { status: 200 });
    expect(await fetchPresetCatalog({ fetchImpl })).toBeNull();
  });

  test("네트워크 오류면 null", async () => {
    const fetchImpl: PresetFetch = async () => {
      throw new TypeError("Network request failed");
    };
    expect(await fetchPresetCatalog({ fetchImpl })).toBeNull();
  });

  test("시간 제한을 넘으면 null (Review Focus 4)", async () => {
    const never: PresetFetch = (_u, init) =>
      new Promise((_, rej) =>
        init?.signal?.addEventListener("abort", () => rej(new Error("aborted"))),
      );
    expect(await fetchPresetCatalog({ fetchImpl: never, timeoutMs: 20 })).toBeNull();
  });

  test("끊기를 무시하는 요청도 시간 제한이 지나면 null", async () => {
    const ignoresAbort: PresetFetch = () => new Promise<Response>(() => {});
    expect(await fetchPresetCatalog({ fetchImpl: ignoresAbort, timeoutMs: 20 })).toBeNull();
  });
});
