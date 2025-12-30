import axios from "axios";
import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";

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
 * 서버 OCR API 응답 타입 (실제 서버 응답 구조)
 */
interface ServerOCRResponse {
  code: number;
  message: string;
  data?: {
    description: string; // JSON 문자열 형태
  };
}

/**
 * 이미지를 Base64로 변환하는 함수 (React Native 최적화)
 * @param imageUri 이미지 URI
 * @returns Base64 인코딩된 이미지 데이터
 */
const convertImageToBase64 = async (imageUri: string): Promise<string> => {
  try {
    // React Native에서 FileSystem을 사용하여 Base64 변환
    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: "base64",
    });

    return base64;
  } catch (error) {
    console.error("[OCRApiService] 이미지 Base64 변환 실패:", error);
    throw new Error("이미지 변환에 실패했습니다.");
  }
};

/**
 * 서버 OCR API를 호출하여 이미지 분석
 * @param imageUri 분석할 이미지 URI
 * @returns OCR 분석 결과
 */
export const analyzeImageWithOCR = async (
  imageUri: string
): Promise<OCRApiResponse> => {
  try {
    // 이미지를 Base64로 변환
    const imageBase64 = await convertImageToBase64(imageUri);

    // API 요청
    const response = await axios.post(
      `${API_BASE_URL}/api/ai/analyze-image`,
      {
        image: imageBase64,
      },
      {
        timeout: 30000, // 30초 타임아웃
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      }
    );

    // 서버 응답을 클라이언트 형식으로 변환
    const serverResponse: ServerOCRResponse = response.data;

    // 성공 여부 확인 (code가 200이면 성공)
    const isSuccess = serverResponse.code === 200;

    if (isSuccess && serverResponse.data?.description) {
      try {
        // description에서 JSON 파싱
        const parsedData = JSON.parse(serverResponse.data.description);

        const result: OCRApiResponse = {
          success: true,
          message: serverResponse.message,
          data: {
            serviceName: parsedData.serviceName || "",
            price: parsedData.price || 0,
            currency: parsedData.currency || "KRW",
            billingCycle: parsedData.billingCycle || "monthly",
            category: parsedData.category || "",
            confidence: parsedData.confidence || 0,
          },
        };

        return result;
      } catch (parseError) {
        console.error("[OCRApiService] JSON 파싱 실패:", parseError);

        // 파싱 실패 시 실패 응답 반환
        const result: OCRApiResponse = {
          success: false,
          message: "응답 데이터 파싱에 실패했습니다.",
        };

        return result;
      }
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
