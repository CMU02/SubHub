import { describe, expect, test } from "bun:test";
import { classifyOcrResponse, OcrNetworkError, requestOcr } from "../ocrApi";
import { PRESET_API_BASE_URL } from "../presetApi";

const okBody = {
  serviceName: "Netflix",
  price: 17000,
  currency: "KRW",
  billingCycle: "monthly",
  paymentDate: null,
  category: "streaming",
  preset: null,
};

describe("OCR API 클라이언트", () => {
  test("classifyOcrResponse가 상태 코드를 분류함", () => {
    expect(classifyOcrResponse(200, okBody).kind).toBe("ok");
    expect(classifyOcrResponse(200, { nope: 1 }).kind).toBe("error");
    for (const s of [400, 413, 422]) {
      expect(classifyOcrResponse(s, { error: "x" }).kind).toBe("unreadable");
    }
    for (const s of [429, 503]) expect(classifyOcrResponse(s, {}).kind).toBe("unavailable");
    for (const s of [500, 502, 404]) expect(classifyOcrResponse(s, {}).kind).toBe("error");
  });

  test("requestOcr가 /api/ocr로 POST함", async () => {
    let url = "";
    let method = "";
    const outcome = await requestOcr(new FormData(), {
      fetchImpl: async (u, init) => {
        url = u;
        method = init?.method ?? "";
        return Response.json(okBody);
      },
    });
    expect(url).toBe(`${PRESET_API_BASE_URL}/api/ocr`);
    expect(method).toBe("POST");
    expect(outcome.kind).toBe("ok");
  });

  test("응답 본문이 JSON이 아니어도 상태 코드로 분류함", async () => {
    const bad = (status: number) => async () => new Response("<html>", { status });
    expect((await requestOcr(new FormData(), { fetchImpl: bad(200) })).kind).toBe("error");
    expect((await requestOcr(new FormData(), { fetchImpl: bad(422) })).kind).toBe("unreadable");
  });

  test("연결 실패는 OcrNetworkError, 시간 초과는 error", async () => {
    await expect(
      requestOcr(new FormData(), {
        fetchImpl: async () => {
          throw new TypeError("Network request failed");
        },
      }),
    ).rejects.toBeInstanceOf(OcrNetworkError);
    const never = () => new Promise<Response>(() => {});
    expect(await requestOcr(new FormData(), { fetchImpl: never, timeoutMs: 20 })).toEqual({
      kind: "error",
    });
  });

  test("끊기 신호로 fetch가 거부돼도 시간 초과는 error", async () => {
    const aborting = (_u: string, init?: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
      });
    expect(await requestOcr(new FormData(), { fetchImpl: aborting, timeoutMs: 20 })).toEqual({
      kind: "error",
    });
  });
});
