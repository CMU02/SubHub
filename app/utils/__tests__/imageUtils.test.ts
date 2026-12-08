// resizeImageForOCR: 서버(/api/ocr)는 JPEG·PNG만 받으므로 크기가 작아도 JPEG 변환본을 보내야 함
import { beforeEach, describe, expect, mock, test } from "bun:test";

type Call = { uri: string; actions: unknown[]; options: Record<string, unknown> };
const calls: Call[] = [];
// 원본 크기 (가짜 manipulateAsync가 돌려줄 값)
let original = { width: 800, height: 600 };

mock.module("expo-image-manipulator", () => ({
  SaveFormat: { JPEG: "jpeg", PNG: "png", WEBP: "webp" },
  manipulateAsync: async (uri: string, actions: unknown[], options: Record<string, unknown>) => {
    calls.push({ uri, actions, options });
    const resized = actions.length > 0;
    return {
      uri: resized ? "file:///resized.jpg" : "file:///converted.jpg",
      width: resized ? 1024 : original.width,
      height: resized ? 768 : original.height,
    };
  },
}));

const load = async () => (await import("../imageUtils")).resizeImageForOCR;

describe("resizeImageForOCR", () => {
  beforeEach(() => {
    calls.length = 0;
    original = { width: 800, height: 600 };
  });

  test("이미 작은 HEIC·WebP도 원본이 아니라 JPEG 변환본을 돌려줌", async () => {
    const resize = await load();
    const uri = await resize("file:///small.heic");
    expect(uri).toBe("file:///converted.jpg");
    expect(calls).toHaveLength(1);
    expect(calls[0]?.options.format).toBe("jpeg");
  });

  test("큰 사진은 줄인 JPEG를 돌려줌", async () => {
    original = { width: 4000, height: 3000 };
    const resize = await load();
    expect(await resize("file:///big.heic")).toBe("file:///resized.jpg");
    expect(calls.at(-1)?.options.format).toBe("jpeg");
  });
});
