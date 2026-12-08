import { useMutation } from "@tanstack/react-query";
import { type OcrOutcome, shouldRetryOcr } from "../services/ocrApi";
import { analyzeImage } from "../services/ocrApiService";

/**
 * 사진 분석(POST /api/ocr) Mutation Hook
 * - 결과는 OcrOutcome(성공·못 읽음·잠시 불가·오류)로 돌려받음
 * - 자동 재시도는 연결 실패(OcrNetworkError)에만 1번 (shouldRetryOcr, services/ocrApi.ts에서 테스트)
 */
export const useOCRMutation = () => {
  return useMutation<OcrOutcome, Error, string>({
    mutationFn: analyzeImage,
    retry: shouldRetryOcr,
    retryDelay: 1000,
  });
};
