/**
 * 성능 모니터링 유틸리티
 * OCR 처리 시간, 메모리 사용량 등을 측정하고 로깅합니다
 */

interface PerformanceMetric {
  operation: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  metadata?: Record<string, any>;
}

class PerformanceMonitor {
  private metrics: Map<string, PerformanceMetric> = new Map();
  private readonly PERFORMANCE_THRESHOLD_MS = 3000; // 3초

  /**
   * 작업 시작 시간을 기록합니다
   * @param operationId 작업 식별자
   * @param operation 작업 이름
   * @param metadata 추가 메타데이터
   */
  start(
    operationId: string,
    operation: string,
    metadata?: Record<string, any>
  ): void {
    this.metrics.set(operationId, {
      operation,
      startTime: Date.now(),
      metadata,
    });

    if (__DEV__) {
      console.log(`[Performance] ${operation} 시작`, metadata);
    }
  }

  /**
   * 작업 종료 시간을 기록하고 성능 메트릭을 로깅합니다
   * @param operationId 작업 식별자
   * @param additionalMetadata 추가 메타데이터
   */
  end(operationId: string, additionalMetadata?: Record<string, any>): void {
    const metric = this.metrics.get(operationId);

    if (!metric) {
      if (__DEV__) {
        console.warn(`[Performance] 시작되지 않은 작업: ${operationId}`);
      }
      return;
    }

    const endTime = Date.now();
    const duration = endTime - metric.startTime;

    metric.endTime = endTime;
    metric.duration = duration;

    // 메타데이터 병합
    if (additionalMetadata) {
      metric.metadata = { ...metric.metadata, ...additionalMetadata };
    }

    // 성능 로깅
    this.logPerformance(metric);

    // 메트릭 제거
    this.metrics.delete(operationId);
  }

  /**
   * 성능 메트릭을 로깅합니다
   * @param metric 성능 메트릭
   */
  private logPerformance(metric: PerformanceMetric): void {
    const { operation, duration, metadata } = metric;

    if (!duration) {
      return;
    }

    // 성능 임계값 초과 여부 확인
    const isSlowOperation = duration > this.PERFORMANCE_THRESHOLD_MS;

    if (__DEV__) {
      const logLevel = isSlowOperation ? "⚠️ SLOW" : "✓";
      console.log(
        `[Performance] ${logLevel} ${operation} 완료: ${duration}ms`,
        metadata
      );

      // 95 percentile 기준 체크 (3초)
      if (isSlowOperation) {
        console.warn(
          `[Performance] ${operation}이(가) 성능 목표(3초)를 초과했습니다: ${duration}ms`
        );
      }
    }
  }

  /**
   * 메모리 사용량을 로깅합니다 (개발 환경에서만)
   * @param label 로그 레이블
   */
  logMemoryUsage(label: string): void {
    if (__DEV__) {
      // React Native에서는 performance.memory가 없으므로
      // 간단한 로그만 출력
      console.log(`[Performance] 메모리 체크: ${label}`);
    }
  }

  /**
   * 이미지 압축 효과를 로깅합니다
   * @param originalSize 원본 이미지 크기 (bytes)
   * @param compressedSize 압축된 이미지 크기 (bytes)
   */
  logCompressionEffect(originalSize: number, compressedSize: number): void {
    const compressionRatio = (
      ((originalSize - compressedSize) / originalSize) *
      100
    ).toFixed(2);

    console.log(
      `[Performance] 이미지 압축 효과:`,
      `\n  원본: ${this.formatBytes(originalSize)}`,
      `\n  압축: ${this.formatBytes(compressedSize)}`,
      `\n  압축률: ${compressionRatio}%`
    );
  }

  /**
   * 바이트를 읽기 쉬운 형식으로 변환합니다
   * @param bytes 바이트 수
   * @returns 포맷된 문자열
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return "0 Bytes";

    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }
}

// 싱글톤 인스턴스 export
export default new PerformanceMonitor();
