export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export type ImageMime = "image/jpeg" | "image/png";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** 파일 앞 바이트로 JPEG/PNG를 판별한다. 그 밖의 형식이거나 너무 짧으면 null. */
export function detectImageType(bytes: Uint8Array): ImageMime | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (bytes.length >= PNG_SIGNATURE.length && PNG_SIGNATURE.every((b, i) => bytes[i] === b)) {
    return "image/png";
  }
  return null;
}

const CHUNK = 0x8000;

/** base64 데이터 URL로 바꾼다. 큰 배열을 한 번에 펼치면 스택이 넘치므로 나눠서 처리한다. */
export function toDataUrl(bytes: Uint8Array, mime: ImageMime): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return `data:${mime};base64,${btoa(binary)}`;
}
