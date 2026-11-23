/**
 * OCR 분석 결과 데이터 (서버 응답의 data 필드)
 */
export interface OcrAnalysisData {
  serviceName: string;
  price: number;
  currency: string;
  billingCycle: string;
  category: string;
  confidence: number;
}

/**
 * 서버 OCR API 응답 (code가 200이면 성공)
 */
export interface ServerOcrResponse {
  code: number;
  message: string;
  data?: OcrAnalysisData;
}
