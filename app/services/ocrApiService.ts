import type { OcrAnalysisData, ServerOcrResponse } from "@subhub/shared";
import axios from "axios";
import { resizeImageForOCR } from "../utils/imageUtils";
import { type OcrOutcome, requestOcr } from "./ocrApi";

/**
 * OCR API 서비스
 * 서버의 AI OCR 분석 API를 호출하여 이미지에서 구독 정보를 추출합니다.
 */

// API 기본 URL - 환경에 맞게 수정하세요
const getApiBaseUrl = () => {
  return "https://subhubserver.hyeonjun1968.workers.dev";
};

const API_BASE_URL = getApiBaseUrl();

/**
 * OCR API 응답 타입
 */
export interface OCRApiResponse {
  success: boolean;
  message: string;
  data?: OcrAnalysisData;
}

/**
 * React Native FormData 파일 객체 타입
 */
interface FormDataFile {
  uri: string;
  type: string;
  name: string;
}

/**
 * 이미지를 multipart/form-data로 서버에 전송하여 OCR 분석
 * @param imageUri 분석할 이미지 URI
 * @returns OCR 분석 결과
 */
export const analyzeImageWithOCR = async (imageUri: string): Promise<OCRApiResponse> => {
  try {
    // 이미지 리사이징 (OCR 최적화)
    console.log("[OCRApiService] 이미지 리사이징 시작...");
    const resizedImageUri = await resizeImageForOCR(imageUri);

    // FormData 생성
    const formData = new FormData();

    // 리사이징된 이미지 파일을 FormData에 추가
    const fileObject: FormDataFile = {
      uri: resizedImageUri,
      type: "image/jpeg",
      name: "image.jpg",
    };

    formData.append("image", fileObject as unknown as Blob);

    // API 요청
    const response = await axios.post(`${API_BASE_URL}/api/ai/analyze-image`, formData, {
      timeout: 30000, // 30초 타임아웃
      // Content-Type은 지정하지 않음: RN 네이티브 네트워킹이 boundary 포함 헤더를 설정
      headers: {
        Accept: "application/json",
      },
    });

    // 서버 응답을 클라이언트 형식으로 변환
    const serverResponse: ServerOcrResponse = response.data;

    if (__DEV__) {
      console.log("[OCRApiService] 서버 응답:", serverResponse);
    }

    // 성공 여부 확인 (code가 200이면 성공)
    const isSuccess = serverResponse.code === 200;

    if (isSuccess && serverResponse.data) {
      // 의미있는 데이터가 있는지 확인
      const hasValidData =
        serverResponse.data.serviceName ||
        (serverResponse.data.price && serverResponse.data.price > 0) ||
        serverResponse.data.currency ||
        serverResponse.data.category;

      // 모든 필드가 null이거나 빈 값인 경우 실패로 처리
      if (!hasValidData) {
        const result: OCRApiResponse = {
          success: false,
          message: "텍스트를 인식할 수 없습니다. 다시 시도해주세요.",
        };
        return result;
      }

      // 서버에서 직접 구조화된 데이터를 받음
      const result: OCRApiResponse = {
        success: true,
        message: serverResponse.message,
        data: {
          serviceName: serverResponse.data.serviceName || "",
          price: serverResponse.data.price || 0,
          currency: serverResponse.data.currency || "KRW",
          billingCycle: serverResponse.data.billingCycle || "monthly",
          category: serverResponse.data.category || "",
          confidence: serverResponse.data.confidence || 0,
        },
      };

      return result;
    } else {
      // 서버에서 실패 응답을 보낸 경우
      const result: OCRApiResponse = {
        success: false,
        message: serverResponse.message || "OCR 분석에 실패했습니다.",
      };

      return result;
    }
  } catch (error) {
    // 요청 설정·응답 본문이 담긴 에러 객체 전체는 개발 모드에서만 출력
    if (__DEV__) {
      console.error("[OCRApiService] 에러 객체:", error);
    } else if (axios.isAxiosError(error)) {
      console.error("[OCRApiService] 요청 실패:", error.code, error.response?.status);
    }

    if (axios.isAxiosError(error)) {
      if (error.code === "ECONNABORTED") {
        throw new Error("요청 시간이 초과되었습니다. 다시 시도해주세요.");
      } else if (error.code === "NETWORK_ERROR" || error.message.includes("Network Error")) {
        throw new Error(
          `서버에 연결할 수 없습니다.\n서버 URL: ${API_BASE_URL}\n네트워크 연결과 서버 상태를 확인해주세요.`,
        );
      } else if (error.response) {
        // 서버 응답이 있는 경우
        const errorMessage = error.response.data?.message || "서버에서 오류가 발생했습니다.";
        throw new Error(errorMessage);
      } else if (error.request) {
        // 네트워크 오류
        throw new Error(`네트워크 연결을 확인해주세요.\n서버 URL: ${API_BASE_URL}`);
      }
    }

    throw new Error("OCR 분석 중 오류가 발생했습니다.");
  }
};

/**
 * 사진을 리사이즈해 새 OCR API(/api/ocr)로 분석함
 * @param imageUri 분석할 이미지 URI
 */
export const analyzeImage = async (imageUri: string): Promise<OcrOutcome> => {
  const resizedImageUri = await resizeImageForOCR(imageUri);
  const formData = new FormData();
  const fileObject: FormDataFile = { uri: resizedImageUri, type: "image/jpeg", name: "image.jpg" };
  formData.append("image", fileObject as unknown as Blob);
  return requestOcr(formData);
};

/**
 * OCR API 서비스 기본 내보내기
 */
const ocrApiService = {
  analyzeImageWithOCR,
};

export default ocrApiService;
