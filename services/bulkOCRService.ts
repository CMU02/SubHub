import ocrService from "./ocrService";
import subscriptionParser from "./subscriptionParser";
import { ParsedSubscription } from "../types/Subscription";
import performanceMonitor from "../utils/performanceMonitor";

/**
 * 배치 OCR 처리 진행 상태
 */
export interface BulkOCRProgress {
  current: number; // 현재 처리 중인 이미지 인덱스 (1부터 시작)
  total: number; // 전체 이미지 개수
  currentImageUri: string; // 현재 처리 중인 이미지 URI
}

/**
 * 배치 OCR 처리 결과
 */
export interface BulkOCRResult {
  success: boolean; // 전체 처리 성공 여부
  results: ParsedSubscription[]; // 파싱된 구독 정보 배열
  failedCount: number; // 실패한 이미지 개수
  totalCount: number; // 전체 이미지 개수
}

/**
 * 배치 OCR 서비스
 * 여러 이미지를 순차적으로 처리하여 구독 정보를 추출합니다
 */
class BulkOCRService {
  // 최대 병렬 처리 개수 (메모리 관리)
  private readonly MAX_PARALLEL = 2;

  /**
   * 여러 이미지를 배치로 처리합니다
   * @param imageUris 이미지 URI 배열
   * @param onProgress 진행 상태 콜백 함수 (선택)
   * @returns 배치 OCR 처리 결과
   */
  async processImages(
    imageUris: string[],
    onProgress?: (progress: BulkOCRProgress) => void
  ): Promise<BulkOCRResult> {
    const operationId = `bulk_ocr_${Date.now()}`;
    const startTime = Date.now();

    console.log(
      `[Bulk OCR Service] 배치 OCR 시작: ${imageUris.length}개 이미지`
    );

    // 성능 모니터링 시작
    performanceMonitor.start(operationId, "배치 OCR 처리", {
      imageCount: imageUris.length,
    });

    // 메모리 사용량 체크
    performanceMonitor.logMemoryUsage("배치 OCR 시작");

    const results: ParsedSubscription[] = [];
    let failedCount = 0;

    try {
      // 순차 처리 (메모리 관리를 위해)
      for (let i = 0; i < imageUris.length; i++) {
        const imageUri = imageUris[i];
        const currentIndex = i + 1;

        console.log(
          `[Bulk OCR Service] 이미지 처리 중: ${currentIndex}/${imageUris.length}`
        );

        // 진행 상태 콜백 호출
        if (onProgress) {
          onProgress({
            current: currentIndex,
            total: imageUris.length,
            currentImageUri: imageUri,
          });
        }

        try {
          // 단일 이미지 처리
          const parsedSubscription = await this.processImage(imageUri);
          results.push(parsedSubscription);

          // 성공 로그
          if (!parsedSubscription.isFailed) {
            console.log(
              `[Bulk OCR Service] 이미지 ${currentIndex} 처리 성공: ${parsedSubscription.serviceName}`
            );
          } else {
            console.log(`[Bulk OCR Service] 이미지 ${currentIndex} 인식 실패`);
            failedCount++;
          }
        } catch (error) {
          // 개별 이미지 처리 실패 시에도 계속 진행
          console.error(
            `[Bulk OCR Service] 이미지 ${currentIndex} 처리 오류:`,
            error
          );

          // 실패 항목 추가
          results.push({
            serviceName: "",
            price: 0,
            currency: "KRW",
            isFailed: true,
          });
          failedCount++;
        }

        // 메모리 해제를 위한 가비지 컬렉션 힌트
        // (JavaScript는 자동 가비지 컬렉션이지만, 명시적으로 참조 제거)
        if (global.gc) {
          global.gc();
        }

        // 메모리 사용량 체크
        performanceMonitor.logMemoryUsage(`이미지 ${currentIndex} 처리 완료`);
      }

      const duration = Date.now() - startTime;
      const successCount = imageUris.length - failedCount;

      console.log(
        `[Bulk OCR Service] 배치 OCR 완료: ${successCount}/${imageUris.length} 성공 (${duration}ms)`
      );

      // 성능 모니터링 종료
      performanceMonitor.end(operationId, {
        success: true,
        totalCount: imageUris.length,
        successCount,
        failedCount,
      });

      return {
        success: true,
        results,
        failedCount,
        totalCount: imageUris.length,
      };
    } catch (error) {
      const duration = Date.now() - startTime;

      console.error(`[Bulk OCR Service] 배치 OCR 실패 (${duration}ms):`, error);

      // 성능 모니터링 종료
      performanceMonitor.end(operationId, {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });

      // 부분 성공 결과 반환
      return {
        success: false,
        results,
        failedCount,
        totalCount: imageUris.length,
      };
    }
  }

  /**
   * 단일 이미지를 처리합니다 (내부 메서드)
   * @param imageUri 이미지 URI
   * @returns 파싱된 구독 정보
   */
  private async processImage(imageUri: string): Promise<ParsedSubscription> {
    try {
      // OCR 텍스트 추출
      const ocrResult = await ocrService.recognizeText(imageUri);

      // OCR 실패 시
      if (!ocrResult.success || !ocrResult.text) {
        return {
          serviceName: "",
          price: 0,
          currency: "KRW",
          isFailed: true,
        };
      }

      // 구독 정보 파싱
      const parsedSubscription = subscriptionParser.parse(ocrResult.text);

      // 파싱 결과 검증 (서비스 이름 또는 금액이 없으면 실패로 간주)
      if (!parsedSubscription.serviceName && !parsedSubscription.price) {
        return {
          ...parsedSubscription,
          isFailed: true,
        };
      }

      return parsedSubscription;
    } catch (error) {
      console.error("[Bulk OCR Service] 이미지 처리 오류:", error);

      // 실패 항목 반환
      return {
        serviceName: "",
        price: 0,
        currency: "KRW",
        isFailed: true,
      };
    }
  }

  /**
   * 병렬 처리 버전 (옵션)
   * 최대 MAX_PARALLEL개의 이미지를 동시에 처리합니다
   * @param imageUris 이미지 URI 배열
   * @param onProgress 진행 상태 콜백 함수 (선택)
   * @returns 배치 OCR 처리 결과
   */
  async processImagesParallel(
    imageUris: string[],
    onProgress?: (progress: BulkOCRProgress) => void
  ): Promise<BulkOCRResult> {
    const operationId = `bulk_ocr_parallel_${Date.now()}`;
    const startTime = Date.now();

    console.log(
      `[Bulk OCR Service] 병렬 배치 OCR 시작: ${imageUris.length}개 이미지 (최대 ${this.MAX_PARALLEL}개 동시 처리)`
    );

    // 성능 모니터링 시작
    performanceMonitor.start(operationId, "병렬 배치 OCR 처리", {
      imageCount: imageUris.length,
      maxParallel: this.MAX_PARALLEL,
    });

    // 메모리 사용량 체크
    performanceMonitor.logMemoryUsage("병렬 배치 OCR 시작");

    const results: ParsedSubscription[] = new Array(imageUris.length);
    let failedCount = 0;
    let completedCount = 0;

    try {
      // 청크 단위로 병렬 처리
      for (let i = 0; i < imageUris.length; i += this.MAX_PARALLEL) {
        const chunk = imageUris.slice(i, i + this.MAX_PARALLEL);
        const chunkPromises = chunk.map(async (imageUri, chunkIndex) => {
          const globalIndex = i + chunkIndex;

          // 진행 상태 콜백 호출
          if (onProgress) {
            onProgress({
              current: globalIndex + 1,
              total: imageUris.length,
              currentImageUri: imageUri,
            });
          }

          try {
            const parsedSubscription = await this.processImage(imageUri);
            results[globalIndex] = parsedSubscription;

            if (parsedSubscription.isFailed) {
              failedCount++;
            }

            completedCount++;
          } catch (error) {
            console.error(
              `[Bulk OCR Service] 이미지 ${globalIndex + 1} 처리 오류:`,
              error
            );

            results[globalIndex] = {
              serviceName: "",
              price: 0,
              currency: "KRW",
              isFailed: true,
            };
            failedCount++;
            completedCount++;
          }
        });

        // 청크 완료 대기
        await Promise.all(chunkPromises);

        // 메모리 해제
        if (global.gc) {
          global.gc();
        }

        // 메모리 사용량 체크
        performanceMonitor.logMemoryUsage(
          `청크 ${Math.floor(i / this.MAX_PARALLEL) + 1} 처리 완료`
        );
      }

      const duration = Date.now() - startTime;
      const successCount = imageUris.length - failedCount;

      console.log(
        `[Bulk OCR Service] 병렬 배치 OCR 완료: ${successCount}/${imageUris.length} 성공 (${duration}ms)`
      );

      // 성능 모니터링 종료
      performanceMonitor.end(operationId, {
        success: true,
        totalCount: imageUris.length,
        successCount,
        failedCount,
      });

      return {
        success: true,
        results,
        failedCount,
        totalCount: imageUris.length,
      };
    } catch (error) {
      const duration = Date.now() - startTime;

      console.error(
        `[Bulk OCR Service] 병렬 배치 OCR 실패 (${duration}ms):`,
        error
      );

      // 성능 모니터링 종료
      performanceMonitor.end(operationId, {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });

      return {
        success: false,
        results: results.filter((r) => r !== undefined),
        failedCount,
        totalCount: imageUris.length,
      };
    }
  }
}

// 싱글톤 인스턴스 export
export default new BulkOCRService();
