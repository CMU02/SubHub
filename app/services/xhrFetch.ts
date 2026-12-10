// XMLHttpRequest로 보내는 fetch 모양 함수. 사진 업로드(services/ocrApiService.ts)에 씀
// Expo SDK 58은 전역 fetch를 expo/fetch로 바꾸는데, expo/fetch는 React Native식 파일 항목
// (FormData.append(name, { uri, name, type }))을 지원하지 않아 요청이 서버에 닿기 전에 "Network request failed"로 끝남.
// React Native의 XMLHttpRequest는 이 항목을 파일로 올려 줌 (예전 axios 경로와 같은 방식)
import type { PresetFetch } from "./presetApi";

const abortError = () => {
  const error = new Error("Aborted");
  error.name = "AbortError";
  return error;
};

/** method·body·signal만 씀. 응답은 본문 문자열과 상태 코드만 담은 Response */
export const xhrFetch: PresetFetch = (url, init = {}) =>
  new Promise<Response>((resolve, reject) => {
    const { signal } = init;
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const xhr = new XMLHttpRequest();
    const onAbort = () => xhr.abort();
    const cleanup = () => signal?.removeEventListener("abort", onAbort);

    xhr.open(init.method ?? "GET", url);
    xhr.onload = () => {
      cleanup();
      // Response는 200~599 밖의 상태(응답 없이 끝난 0 등)에서 RangeError를 던짐.
      // 콜백 안 예외는 Promise를 끝내지 못해 시간 초과까지 멈추므로 연결 실패로 거부함
      if (xhr.status < 200 || xhr.status > 599) {
        reject(new TypeError("Network request failed"));
        return;
      }
      resolve(new Response(xhr.responseText, { status: xhr.status }));
    };
    xhr.onerror = () => {
      cleanup();
      reject(new TypeError("Network request failed"));
    };
    xhr.ontimeout = xhr.onerror;
    xhr.onabort = () => {
      cleanup();
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort);
    xhr.send((init.body ?? null) as XMLHttpRequestBodyInit | null);
  });
