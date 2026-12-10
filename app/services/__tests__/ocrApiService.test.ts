// analyzeImage: 화면을 닫아 끊긴 요청은 사진 변환(네이티브)도 하지 않음
import { expect, mock, test } from "bun:test";

let manipulated = 0;
mock.module("expo-image-manipulator", () => ({
  SaveFormat: { JPEG: "jpeg", PNG: "png", WEBP: "webp" },
  manipulateAsync: async () => {
    manipulated += 1;
    return { uri: "file:///converted.jpg", width: 800, height: 600 };
  },
}));

test("이미 끊긴 signal이면 사진을 변환하지도 보내지도 않음", async () => {
  const { analyzeImage } = await import("../ocrApiService");
  const controller = new AbortController();
  controller.abort();
  expect(await analyzeImage("file:///photo.heic", controller.signal)).toEqual({ kind: "error" });
  expect(manipulated).toBe(0);
});
