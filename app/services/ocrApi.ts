// OCR 서버(POST /api/ocr) 호출과 응답 분류. RN 모듈을 쓰지 않아 bun test로 확인함 (services/__tests__/ocrApi.test.ts)
// - 결과 내용(서비스명·금액 등)은 로그에 남기지 않음
import type { OcrResult } from "@subhub/shared";
import { ocrHasValue, parseOcrResult } from "../domain/ocr";
import { PRESET_API_BASE_URL, type PresetFetch } from "./presetApi";

/** 분석 결과 분류: 성공 / 못 읽음 / 잠시 불가 / 오류 */
export type OcrOutcome =
  | { kind: "ok"; result: OcrResult }
  | { kind: "unreadable" }
  | { kind: "unavailable" }
  | { kind: "error" };

/** 연결 자체가 안 됨 (한 번 다시 시도할 만한 오류) */
export class OcrNetworkError extends Error {}

/**
 * React Query 자동 재시도 조건: 연결 실패(OcrNetworkError)에만 1번.
 * 429·503·502·시간 초과는 결과(OcrOutcome)로 오므로 다시 보내지 않음 (모델 재시도는 서버가 이미 함)
 */
export const shouldRetryOcr = (failureCount: number, error: unknown): boolean =>
  failureCount < 1 && error instanceof OcrNetworkError;

/** 기본 시간 제한 (ms). 서버 전체 예산 25초보다 길게 */
const DEFAULT_TIMEOUT_MS = 30000;

/**
 * 상태 코드와 본문으로 결과를 분류함.
 * 200이어도 폼에 이름·금액을 채울 수 없으면 unreadable (실패인데 AI 촬영 횟수가 줄지 않게)
 */
export const classifyOcrResponse = (status: number, body: unknown): OcrOutcome => {
  if (status === 200) {
    const result = parseOcrResult(body);
    if (!result) return { kind: "error" };
    return ocrHasValue(result) ? { kind: "ok", result } : { kind: "unreadable" };
  }
  if (status === 400 || status === 413 || status === 422) return { kind: "unreadable" };
  if (status === 429 || status === 503) return { kind: "unavailable" };
  return { kind: "error" };
};

export interface RequestOcrOptions {
  /** 테스트에서 바꿔 끼울 fetch. 기본은 전역 fetch */
  fetchImpl?: PresetFetch;
  timeoutMs?: number;
  /** 화면을 닫는 등 호출한 쪽이 끊을 때. 끊긴 요청은 { kind: "error" }로 끝나 다시 보내지 않음 */
  signal?: AbortSignal;
}

/**
 * 사진을 서버로 보내 분석 결과를 받음.
 * 시간 초과 → { kind: "error" }, fetch 거부(연결 실패) → OcrNetworkError
 */
export const requestOcr = async (
  body: FormData,
  { fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS, signal }: RequestOcrOptions = {},
): Promise<OcrOutcome> => {
  if (signal?.aborted) return { kind: "error" };
  const controller = new AbortController();
  let timedOut = false;
  let cancelled = false;
  // 시간 초과나 호출한 쪽의 끊기 중 먼저 온 것으로 끝냄 (fetch가 끊기를 무시해도 기다리지 않음)
  let finishEarly: (outcome: OcrOutcome) => void = () => {};
  const early = new Promise<OcrOutcome>((resolve) => {
    finishEarly = resolve;
  });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
    finishEarly({ kind: "error" });
  }, timeoutMs);
  const onCancel = () => {
    cancelled = true;
    controller.abort();
    finishEarly({ kind: "error" });
  };
  signal?.addEventListener("abort", onCancel);

  const request = async (): Promise<OcrOutcome> => {
    let response: Response;
    try {
      // Content-Type은 지정하지 않음: RN 네이티브 네트워킹이 boundary 포함 헤더를 설정
      response = await fetchImpl(`${PRESET_API_BASE_URL}/api/ocr`, {
        method: "POST",
        body,
        signal: controller.signal,
      });
    } catch {
      // 시간 초과나 호출한 쪽이 끊은 거부는 연결 실패가 아님 (다시 보내지 않음)
      if (timedOut || cancelled) return { kind: "error" };
      throw new OcrNetworkError("Network request failed");
    }
    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      // 본문이 JSON이 아니어도 상태 코드로 분류함
    }
    return classifyOcrResponse(response.status, data);
  };

  try {
    return await Promise.race([request(), early]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onCancel);
  }
};
