import { useMutation } from "@tanstack/react-query";
import { OcrNetworkError, type OcrOutcome } from "../services/ocrApi";
import { analyzeImage } from "../services/ocrApiService";

/**
 * 사진 분석(POST /api/ocr) Mutation Hook
 * - 결과는 OcrOutcome(성공·못 읽음·잠시 불가·오류)로 돌려받음
 * - 자동 재시도는 연결 실패(OcrNetworkError)에만 1번. 429·503·502·시간 초과는 다시 보내지 않음
 *   (모델 재시도는 서버가 이미 함)
 */
export const useOCRMutation = () => {
  return useMutation<OcrOutcome, Error, string>({
    mutationFn: analyzeImage,
    retry: (count, error) => count < 1 && error instanceof OcrNetworkError,
    retryDelay: 1000,
  });
};
