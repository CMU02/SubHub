import { expect, test } from "bun:test";
import { detectImageType, MAX_IMAGE_BYTES, toDataUrl } from "./ocrImage";

test("detectImageType reads magic bytes", () => {
  expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0]))).toBe("image/jpeg");
  expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(
    "image/png",
  );
  expect(detectImageType(new Uint8Array([0x47, 0x49, 0x46, 0x38]))).toBeNull(); // GIF
  expect(detectImageType(new Uint8Array([0xff, 0xd8]))).toBeNull(); // 너무 짧음
  expect(detectImageType(new Uint8Array([]))).toBeNull();
});

test("toDataUrl encodes bytes", () => {
  expect(toDataUrl(new Uint8Array([0xff, 0xd8, 0xff]), "image/jpeg")).toBe(
    "data:image/jpeg;base64,/9j/",
  );
});

test("toDataUrl handles a 4MB image", () => {
  const bytes = new Uint8Array(MAX_IMAGE_BYTES).fill(0xab);
  const url = toDataUrl(bytes, "image/jpeg");
  expect(url.length).toBe("data:image/jpeg;base64,".length + Math.ceil(MAX_IMAGE_BYTES / 3) * 4);
  expect(atob(url.slice(url.indexOf(",") + 1, url.indexOf(",") + 5))).toBe("\xab\xab\xab");
});
