import { describe, expect, test } from "bun:test";
import { classifyOcrResponse, OcrNetworkError, requestOcr, shouldRetryOcr } from "../ocrApi";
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

  test("200이어도 폼에 채울 이름·금액이 없으면 unreadable", () => {
    const empty = { ...okBody, serviceName: null, price: null, currency: null, category: null };
    expect(classifyOcrResponse(200, empty).kind).toBe("unreadable");
    // 주기·날짜만 있는 결과도 채울 이름·금액이 없음
    expect(
      classifyOcrResponse(200, { ...empty, billingCycle: "weekly", paymentDate: "2026-12-15" })
        .kind,
    ).toBe("unreadable");
    // 원·엔은 소수점을 받지 않아 1 미만 금액은 폼에서 비게 됨. 통화가 없으면 폼 기본값 KRW
    expect(classifyOcrResponse(200, { ...empty, price: 0.5, currency: "KRW" }).kind).toBe(
      "unreadable",
    );
    expect(classifyOcrResponse(200, { ...empty, price: 0.5, currency: "JPY" }).kind).toBe(
      "unreadable",
    );
    expect(classifyOcrResponse(200, { ...empty, price: 0.5 }).kind).toBe("unreadable");
    // 달러 0.5, 금액만 있는 원화, 이름만 있는 결과는 성공
    expect(classifyOcrResponse(200, { ...empty, price: 0.5, currency: "USD" }).kind).toBe("ok");
    expect(classifyOcrResponse(200, { ...empty, price: 17000 }).kind).toBe("ok");
    expect(classifyOcrResponse(200, { ...empty, serviceName: "Netflix" }).kind).toBe("ok");
  });

  test("자동 재시도는 연결 실패(OcrNetworkError)에만 1번", () => {
    const network = new OcrNetworkError("Network request failed");
    expect(shouldRetryOcr(0, network)).toBe(true);
    expect(shouldRetryOcr(1, network)).toBe(false);
    // 그 밖의 예외(리사이즈 실패 등)는 다시 보내지 않음. 429·503·502·시간 초과는 예외가 아니라 결과로 옴
    expect(shouldRetryOcr(0, new Error("network timeout"))).toBe(false);
    expect(shouldRetryOcr(0, new TypeError("Network request failed"))).toBe(false);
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

  test("화면을 닫아 끊은 요청은 재시도하지 않는 오류로 끝나고 요청도 끊음", async () => {
    const outside = new AbortController();
    let seen: AbortSignal | undefined;
    const pending = requestOcr(new FormData(), {
      signal: outside.signal,
      fetchImpl: (_u, init) =>
        new Promise<Response>((_resolve, reject) => {
          seen = init?.signal ?? undefined;
          init?.signal?.addEventListener("abort", () => reject(new TypeError("aborted")));
        }),
    });
    outside.abort();
    const outcome = await pending;
    expect(outcome).toEqual({ kind: "error" });
    expect(seen?.aborted).toBe(true);
  });

  test("이미 끊긴 signal이면 보내지 않음", async () => {
    const outside = new AbortController();
    outside.abort();
    let called = false;
    const outcome = await requestOcr(new FormData(), {
      signal: outside.signal,
      fetchImpl: async () => {
        called = true;
        return Response.json({});
      },
    });
    expect(outcome).toEqual({ kind: "error" });
    expect(called).toBe(false);
  });
});
