import type { PresetCurrency, PresetNames } from "./presets";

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

// ---- 새 OCR API (POST /api/ocr) ----

/** OCR로 읽을 수 있는 통화 (앱의 CURRENCY_VALUES와 같음) */
export type OcrCurrency = "KRW" | "USD" | "EUR" | "JPY";

/** OCR로 읽을 수 있는 결제 주기 */
export type OcrBillingCycle = "monthly" | "yearly" | "weekly";

/** OCR로 고를 수 있는 분류 (앱의 CATEGORY_VALUES와 같음) */
export type OcrCategory = "streaming" | "music" | "cloud" | "productivity" | "shopping" | "other";

/** 인기 서비스 목록에서 찾은 서비스. 서버가 D1 목록으로 채움 */
export interface OcrPreset {
  serviceId: string;
  /** 그 서비스의 요금제일 때만 있음 */
  planId: string | null;
  names: PresetNames;
  category: string;
  color: string;
  icon: string;
  /** planId가 있을 때 그 요금제의 월 가격 */
  planPrices: Partial<Record<PresetCurrency, number>> | null;
}

/** POST /api/ocr 성공(200) 응답. 읽지 못했거나 범위 밖인 값은 null */
export interface OcrResult {
  serviceName: string | null;
  /** 0보다 큼 */
  price: number | null;
  currency: OcrCurrency | null;
  billingCycle: OcrBillingCycle | null;
  /** 사진에 보이는 결제·청구 날짜 "YYYY-MM-DD" */
  paymentDate: string | null;
  category: OcrCategory | null;
  preset: OcrPreset | null;
}

/** POST /api/ocr 오류 응답 몸체 { error }의 코드 */
export type OcrErrorCode =
  | "rate_limited"
  | "invalid_image"
  | "too_large"
  | "daily_limit"
  | "upstream"
  | "unreadable";
