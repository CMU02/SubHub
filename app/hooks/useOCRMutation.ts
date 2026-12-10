import { useMutation } from "@tanstack/react-query";
import { type OcrOutcome, shouldRetryOcr } from "../services/ocrApi";
import { analyzeImage } from "../services/ocrApiService";

/**
 * 사진 분석(POST /api/ocr) Mutation Hook
 * - 결과는 OcrOutcome(성공·못 읽음·잠시 불가·오류)로 돌려받음
 * - 자동 재시도는 연결 실패(OcrNetworkError)에만 1번 (shouldRetryOcr, services/ocrApi.ts에서 테스트)
 */
/** 분석할 사진과, 화면을 닫을 때 업로드·재시도를 멈추는 신호 */
export interface OcrRequest {
  imageUri: string;
  signal?: AbortSignal;
}

export const useOCRMutation = () => {
  return useMutation<OcrOutcome, Error, OcrRequest>({
    // 끊긴 요청은 재시도 조건(OcrNetworkError)에 걸리지 않고, 이미 끊긴 신호로는 보내지 않음
    mutationFn: ({ imageUri, signal }) => analyzeImage(imageUri, signal),
    retry: shouldRetryOcr,
    retryDelay: 1000,
  });
};
