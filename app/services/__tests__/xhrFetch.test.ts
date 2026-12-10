import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { xhrFetch } from "../xhrFetch";

// 요청 하나를 흉내 내는 가짜 XMLHttpRequest. 테스트가 respond/fail로 결과를 정함
class FakeXhr {
  static last: FakeXhr | null = null;
  method = "";
  url = "";
  sent: unknown = undefined;
  aborted = false;
  status = 0;
  responseText = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ontimeout: (() => void) | null = null;
  onabort: (() => void) | null = null;
  constructor() {
    FakeXhr.last = this;
  }
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  send(body: unknown) {
    this.sent = body;
  }
  abort() {
    this.aborted = true;
    this.onabort?.();
  }
  respond(status: number, text: string) {
    this.status = status;
    this.responseText = text;
    this.onload?.();
  }
  fail() {
    this.onerror?.();
  }
}

const original = globalThis.XMLHttpRequest;

describe("xhrFetch", () => {
  beforeEach(() => {
    FakeXhr.last = null;
    globalThis.XMLHttpRequest = FakeXhr as unknown as typeof XMLHttpRequest;
  });
  afterEach(() => {
    globalThis.XMLHttpRequest = original;
  });

  test("본문을 그대로 보내고 상태 코드와 JSON을 Response로 돌려줌", async () => {
    const body = new FormData();
    const pending = xhrFetch("https://example.test/api/ocr", { method: "POST", body });
    const xhr = FakeXhr.last as FakeXhr;
    expect(xhr.method).toBe("POST");
    expect(xhr.url).toBe("https://example.test/api/ocr");
    expect(xhr.sent).toBe(body);
    xhr.respond(422, '{"error":"unreadable"}');
    const res = await pending;
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: "unreadable" });
  });

  test("연결 실패는 TypeError로 거부함 (fetch와 같음)", async () => {
    const pending = xhrFetch("https://example.test", { method: "POST" });
    (FakeXhr.last as FakeXhr).fail();
    await expect(pending).rejects.toBeInstanceOf(TypeError);
  });

  test("signal로 끊으면 요청을 멈추고 거부함", async () => {
    const controller = new AbortController();
    const pending = xhrFetch("https://example.test", { method: "POST", signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toBeDefined();
    expect((FakeXhr.last as FakeXhr).aborted).toBe(true);
  });

  test("이미 끊긴 signal이면 보내지 않고 거부함", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      xhrFetch("https://example.test", { signal: controller.signal }),
    ).rejects.toBeDefined();
    expect((FakeXhr.last as FakeXhr | null)?.sent).toBeUndefined();
  });

  test("범위 밖 상태 코드(0 등)로 끝나면 멈추지 않고 연결 실패로 거부함", async () => {
    for (const status of [0, 199, 600]) {
      const pending = xhrFetch("https://example.test", { method: "POST" });
      (FakeXhr.last as FakeXhr).respond(status, "");
      await expect(pending).rejects.toBeInstanceOf(TypeError);
    }
  });
});
