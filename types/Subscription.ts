// 구독 정보 타입 정의

/**
 * 데이터베이스에 저장된 구독 정보
 */
export interface Subscription {
  id: string;
  userId: string;
  serviceName: string;
  category?: string;
  price: number;
  currency: string;
  billingCycle: string;
  paymentDate?: number;
  paymentMethod?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * 새로운 구독 생성 시 필요한 입력 데이터
 */
export interface CreateSubscriptionInput {
  serviceName: string;
  category?: string;
  price: number;
  currency: string;
  billingCycle: string;
  paymentDate?: number;
  paymentMethod?: string;
  imageUrl?: string;
}

/**
 * 구독 정보 업데이트 시 필요한 입력 데이터
 */
export interface UpdateSubscriptionInput
  extends Partial<CreateSubscriptionInput> {}

/**
 * OCR 처리 결과
 */
export interface OCRResult {
  success: boolean;
  text: string;
  error?: string;
}

/**
 * 파싱된 구독 정보
 */
export interface ParsedSubscription {
  serviceName: string;
  price: number | string;
  currency?: string;
}

/**
 * OCR 에러 타입
 */
export enum OCRErrorType {
  NO_TEXT_FOUND = "NO_TEXT_FOUND",
  TIMEOUT = "TIMEOUT",
  PERMISSION_DENIED = "PERMISSION_DENIED",
  UNKNOWN = "UNKNOWN",
}

/**
 * OCR 에러 정보
 */
export interface OCRError {
  type: OCRErrorType;
  message: string;
  originalError?: Error;
}
