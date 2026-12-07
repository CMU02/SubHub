import { describe, expect, test } from "bun:test";
import { fetchPresetCatalog, PRESET_API_BASE_URL, type PresetFetch } from "../presetApi";

/** 모양이 맞는 목록 (서비스 1개) */
const catalog = {
  version: "v",
  services: [
    {
      id: "netflix",
      names: { ko: "넷플릭스" },
      aliases: [],
      category: "streaming",
      color: "#FF3B30",
      icon: "tv",
      plans: [{ id: "std", names: { ko: "스탠다드" }, prices: { KRW: 13500 }, isDefault: true }],
    },
  ],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("인기 서비스 목록 받아오기", () => {
  test("성공: 파싱한 카탈로그와 받은 원본", async () => {
    const fetchImpl: PresetFetch = async () => json(catalog);
    expect(await fetchPresetCatalog({ fetchImpl })).toEqual({ catalog, raw: catalog });
  });

  test("원본은 이 빌드가 모르는 행·필드까지 그대로 (저장본으로 씀)", async () => {
    const body = {
      ...catalog,
      extra: 1,
      services: [
        ...catalog.services,
        { id: "new", name: "새 모양", plans: [{ id: "p", prices: { EUR: 9.99 } }] },
      ],
    };
    const fetchImpl: PresetFetch = async () => json(body);
    const result = await fetchPresetCatalog({ fetchImpl });
    expect(result?.catalog).toEqual(catalog);
    expect(result?.raw).toEqual(body);
  });

  test("요청에 매개변수·본문·헤더가 없음", async () => {
    let calledUrl: unknown;
    let calledInit: RequestInit | undefined;
    const fetchImpl: PresetFetch = async (url, init) => {
      calledUrl = url;
      calledInit = init;
      return json(catalog);
    };
    await fetchPresetCatalog({ fetchImpl });
    expect(calledUrl).toBe(`${PRESET_API_BASE_URL}/api/presets`);
    expect(calledInit?.body).toBeUndefined();
    expect(calledInit?.headers).toBeUndefined();
    expect(calledInit?.method ?? "GET").toBe("GET");
  });

  test("500이면 null", async () => {
    const fetchImpl: PresetFetch = async () => json(catalog, 500);
    expect(await fetchPresetCatalog({ fetchImpl })).toBeNull();
  });

  test("모양이 틀리면 null", async () => {
    const fetchImpl: PresetFetch = async () => json({ foo: 1 });
    expect(await fetchPresetCatalog({ fetchImpl })).toBeNull();
  });

  test("서비스가 모두 모양이 틀려 빠지면 null (저장본을 그대로 씀)", async () => {
    const fetchImpl: PresetFetch = async () =>
      json({
        version: "2027-01-01.1",
        services: [{ id: "netflix", name: "넷플릭스", plans: [{ id: "p", price: 1 }] }],
      });
    expect(await fetchPresetCatalog({ fetchImpl })).toBeNull();
  });

  test("서비스가 하나도 없으면 null", async () => {
    const fetchImpl: PresetFetch = async () => json({ version: "v", services: [] });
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
