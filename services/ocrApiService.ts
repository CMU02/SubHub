import axios from "axios";
import { Platform } from "react-native";
import { resizeImageForOCR } from "../utils/imageUtils";

/**
 * OCR API 서비스
 * 서버의 AI OCR 분석 API를 호출하여 이미지에서 구독 정보를 추출합니다.
 */

// API 기본 URL - 환경에 맞게 수정하세요
const getApiBaseUrl = () => {
  if (__DEV__) {
    // 개발 환경에서 사용할 URL들 - 현재 환경에 맞게 주석을 해제하세요
    return Platform.OS === "ios"
      ? "http:localhost:8080"
      : "http://10.0.2.2:8080";
    // 실제 디바이스 사용 시 (컴퓨터의 실제 IP 주소로 변경)
    // return "http://192.168.1.100:8080"; // 예시 IP - 실제 IP로 변경 필요
  }
  return "https://your-production-api.com";
};

const API_BASE_URL = getApiBaseUrl();

/**
 * OCR API 응답 타입
 */
export interface OCRApiResponse {
  success: boolean;
  message: string;
  data?: {
    serviceName: string;
    price: number;
    currency: string;
    billingCycle: string;
    category: string;
    confidence: number;
  };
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
 * 서버 OCR API 응답 타입 (실제 서버 응답 구조)
 */
interface ServerOCRResponse {
  code: number;
  message: string;
  data?: {
    serviceName: string;
    price: number;
    currency: string;
    billingCycle: string;
    category: string;
    confidence: number;
  };
}

/**
 * 이미지를 multipart/form-data로 서버에 전송하여 OCR 분석
 * @param imageUri 분석할 이미지 URI
 * @returns OCR 분석 결과
 */
export const analyzeImageWithOCR = async (
  imageUri: string
): Promise<OCRApiResponse> => {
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
    const response = await axios.post(
      `${API_BASE_URL}/api/ai/analyze-image`,
      formData,
      {
        timeout: 30000, // 30초 타임아웃
        headers: {
          "Content-Type": "multipart/form-data",
          Accept: "application/json",
        },
      }
    );

    // 서버 응답을 클라이언트 형식으로 변환
    const serverResponse: ServerOCRResponse = response.data;

    console.log(serverResponse);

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
    console.error("[OCRApiService] 에러 객체:", error);

    if (axios.isAxiosError(error)) {
      if (error.code === "ECONNABORTED") {
        throw new Error("요청 시간이 초과되었습니다. 다시 시도해주세요.");
      } else if (
        error.code === "NETWORK_ERROR" ||
        error.message.includes("Network Error")
      ) {
        throw new Error(
          `서버에 연결할 수 없습니다.\n서버 URL: ${API_BASE_URL}\n네트워크 연결과 서버 상태를 확인해주세요.`
        );
      } else if (error.response) {
        // 서버 응답이 있는 경우
        const errorMessage =
          error.response.data?.message || "서버에서 오류가 발생했습니다.";
        throw new Error(errorMessage);
      } else if (error.request) {
        // 네트워크 오류
        throw new Error(
          `네트워크 연결을 확인해주세요.\n서버 URL: ${API_BASE_URL}`
        );
      }
    }

    throw new Error("OCR 분석 중 오류가 발생했습니다.");
  }
};

/**
 * OCR API 서비스 기본 내보내기
 */
const ocrApiService = {
  analyzeImageWithOCR,
};

export default ocrApiService;
