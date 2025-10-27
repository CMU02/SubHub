import { createWorker } from "tesseract.js";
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
 * 이미지에서 텍스트를 추출하는 OCR 서비스 (Tesseract.js 사용)
 */
class OCRService {
  // OCR 처리 타임아웃 (30초 - Tesseract.js는 초기화 시간이 필요)
  private readonly TIMEOUT_MS = 30000;
  // Tesseract Worker (재사용을 위해 캐싱)
  private worker: Awaited<ReturnType<typeof createWorker>> | null = null;
  private isInitializing = false;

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
   * Tesseract Worker를 초기화합니다 (재사용을 위해 캐싱)
   */
  private async initializeWorker(): Promise<void> {
    if (this.worker || this.isInitializing) {
      return;
    }

    this.isInitializing = true;
    console.log("[OCR Service] Tesseract Worker 초기화 시작");

    try {
      this.worker = await createWorker("kor+eng", 1, {
        logger: (m) => {
          // 진행 상황 로깅 (개발 환경에서만)
          if (__DEV__ && m.status === "recognizing text") {
            console.log(
              `[Tesseract] 진행률: ${(m.progress * 100).toFixed(1)}%`
            );
          }
        },
      });
      console.log("[OCR Service] Tesseract Worker 초기화 완료");
    } catch (error) {
      console.error("[OCR Service] Worker 초기화 실패:", error);
      this.worker = null;
      throw error;
    } finally {
      this.isInitializing = false;
    }
  }

  /**
   * Tesseract Worker를 종료합니다
   */
  async terminateWorker(): Promise<void> {
    if (this.worker) {
      console.log("[OCR Service] Tesseract Worker 종료");
      await this.worker.terminate();
      this.worker = null;
    }
  }

  /**
   * Tesseract.js를 사용하여 이미지에서 텍스트 추출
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
      // Worker 초기화
      await this.initializeWorker();

      if (!this.worker) {
        throw new Error("Worker 초기화 실패");
      }

      // 이미지 압축 (5MB 이상인 경우)
      const processedImageUri = await compressImageIfNeeded(imageUri);

      // Tesseract.js OCR 실행 (타임아웃 적용)
      const result = await this.withTimeout(
        this.worker.recognize(processedImageUri),
        this.TIMEOUT_MS
      );

      const duration = Date.now() - startTime;
      console.log(`[OCR Service] OCR 처리 완료 (${duration}ms)`);

      // 텍스트가 추출되지 않은 경우
      if (!result.data.text || result.data.text.trim().length === 0) {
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

      const extractedText = result.data.text;
      console.log(`[OCR Service] 추출된 텍스트: ${extractedText}`);
      console.log(
        `[OCR Service] 추출된 텍스트 길이: ${extractedText.length}자`
      );
      console.log(
        `[OCR Service] 신뢰도: ${result.data.confidence.toFixed(2)}%`
      );

      // 메모리 사용량 체크
      performanceMonitor.logMemoryUsage("OCR 완료 후");

      // 성능 모니터링 종료
      performanceMonitor.end(operationId, {
        success: true,
        textLength: extractedText.length,
        confidence: result.data.confidence,
      });

      // 성공
      return {
        success: true,
        text: extractedText,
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
