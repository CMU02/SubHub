import TextRecognition from "@react-native-ml-kit/text-recognition";
import { compressImageIfNeeded } from "../utils/imageCompressor";
import performanceMonitor from "../utils/performanceMonitor";

// OCR 에러 타입 정의
export enum OCRErrorType {
  NO_TEXT_FOUND = "NO_TEXT_FOUND",
  TIMEOUT = "TIMEOUT",
  PERMISSION_DENIED = "PERMISSION_DENIED",
  UNKNOWN = "UNKNOWN",
}

// OCR 에러 인터페이스
export interface OCRError {
  type: OCRErrorType;
  message: string;
  originalError?: Error;
}

// OCR 결과 인터페이스
export interface OCRResult {
  success: boolean;
  text: string;
  error?: OCRError;
}

/**
 * 이미지에서 텍스트를 추출하는 OCR 서비스
 */
class OCRService {
  // OCR 처리 타임아웃 (15초)
  private readonly TIMEOUT_MS = 15000;

  /**
   * Promise에 타임아웃을 적용합니다
   * @param promise 원본 Promise
   * @param timeoutMs 타임아웃 시간 (밀리초)
   * @returns 타임아웃이 적용된 Promise
   */
  private withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error("TIMEOUT")), timeoutMs)
      ),
    ]);
  }

  /**
   * 에러를 로깅합니다
   * @param context 에러 발생 컨텍스트
   * @param error 에러 객체
   */
  private logError(context: string, error: unknown): void {
    console.error(`[OCR Service] ${context}:`, error);

    // 추가 에러 정보 로깅
    if (error instanceof Error) {
      console.error(`[OCR Service] Error name: ${error.name}`);
      console.error(`[OCR Service] Error message: ${error.message}`);
      if (error.stack) {
        console.error(`[OCR Service] Stack trace: ${error.stack}`);
      }
    }
  }

  /**
   * ML Kit Text Recognition을 사용하여 이미지에서 텍스트 추출
   * @param imageUri 이미지 파일 URI
   * @returns OCR 결과 (성공 여부, 추출된 텍스트, 에러 정보)
   */
  async recognizeText(imageUri: string): Promise<OCRResult> {
    const operationId = `ocr_${Date.now()}`;
    const startTime = Date.now();
    console.log(`[OCR Service] OCR 처리 시작: ${imageUri}`);

    // 성능 모니터링 시작
    performanceMonitor.start(operationId, "OCR 텍스트 추출", {
      imageUri,
    });

    // 메모리 사용량 체크
    performanceMonitor.logMemoryUsage("OCR 시작 전");

    try {
      // 이미지 압축 (5MB 이상인 경우)
      const processedImageUri = await compressImageIfNeeded(imageUri);

      // ML Kit Text Recognition API 호출 (타임아웃 적용)
      const result = await this.withTimeout(
        TextRecognition.recognize(processedImageUri),
        this.TIMEOUT_MS
      );

      const duration = Date.now() - startTime;
      console.log(`[OCR Service] OCR 처리 완료 (${duration}ms)`);

      // 텍스트가 추출되지 않은 경우
      if (!result.text || result.text.trim().length === 0) {
        this.logError("텍스트 없음", new Error("NO_TEXT_FOUND"));

        // 성능 모니터링 종료
        performanceMonitor.end(operationId, {
          success: false,
          textLength: 0,
        });

        return {
          success: false,
          text: "",
          error: {
            type: OCRErrorType.NO_TEXT_FOUND,
            message: "텍스트를 인식할 수 없습니다. 수동으로 입력해주세요",
          },
        };
      }
      console.log(`[OCR Service] 추출된 텍스트: ${result.text}`);
      console.log(`[OCR Service] 추출된 텍스트 길이: ${result.text.length}자`);

      // 메모리 사용량 체크
      performanceMonitor.logMemoryUsage("OCR 완료 후");

      // 성능 모니터링 종료
      performanceMonitor.end(operationId, {
        success: true,
        textLength: result.text.length,
      });

      // 성공
      return {
        success: true,
        text: result.text,
      };
    } catch (error) {
      const duration = Date.now() - startTime;

      // 에러 처리
      const ocrError: OCRError = {
        type: OCRErrorType.UNKNOWN,
        message: "오류가 발생했습니다. 다시 시도해주세요",
        originalError: error as Error,
      };

      // 타임아웃 에러 확인
      if (error instanceof Error && error.message === "TIMEOUT") {
        ocrError.type = OCRErrorType.TIMEOUT;
        ocrError.message = "처리 시간이 너무 오래 걸립니다. 다시 시도해주세요";
        this.logError(`타임아웃 (${duration}ms)`, error);
      }
      // 권한 거부 에러 확인
      else if (error instanceof Error && error.message.includes("permission")) {
        ocrError.type = OCRErrorType.PERMISSION_DENIED;
        ocrError.message = "카메라 권한이 필요합니다";
        this.logError("권한 거부", error);
      }
      // 기타 에러
      else {
        this.logError(`OCR 실패 (${duration}ms)`, error);
      }

      // 성능 모니터링 종료
      performanceMonitor.end(operationId, {
        success: false,
        error: ocrError.type,
      });

      return {
        success: false,
        text: "",
        error: ocrError,
      };
    }
  }
}

// 싱글톤 인스턴스 export
export default new OCRService();
