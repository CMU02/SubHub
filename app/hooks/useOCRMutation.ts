import { useMutation } from "@tanstack/react-query";
import { analyzeImageWithOCR, type OCRApiResponse } from "../services/ocrApiService";

/**
 * OCR 이미지 분석을 위한 React Query Mutation Hook
 *
 * 기능:
 * - 이미지 URI를 받아 OCR 분석 수행
 * - 로딩 상태 관리
 * - 에러 처리 및 재시도
 * - 성능 최적화된 비동기 처리
 */
export const useOCRMutation = () => {
  return useMutation<OCRApiResponse, Error, string>({
    mutationFn: async (imageUri: string) => {
      if (!imageUri) {
        throw new Error("이미지 URI가 필요합니다.");
      }

      return await analyzeImageWithOCR(imageUri);
    },

    // 에러 발생 시 재시도 조건
    retry: (failureCount, error) => {
      // 네트워크 에러나 서버 에러인 경우에만 재시도
      if (failureCount < 2) {
        const errorMessage = error.message.toLowerCase();
        return (
          errorMessage.includes("network") ||
          errorMessage.includes("timeout") ||
          errorMessage.includes("서버")
        );
      }
      return false;
    },

    // 재시도 간격 (지수 백오프)
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),

    // 타임아웃 설정 (30초)
    meta: {
      timeout: 30000,
    },
  });
};

/**
 * OCR 결과 타입 가드
 */
export const isOCRSuccess = (
  result: OCRApiResponse,
): result is OCRApiResponse & {
  success: true;
  data: NonNullable<OCRApiResponse["data"]>;
} => {
  return result.success === true && !!result.data;
};
