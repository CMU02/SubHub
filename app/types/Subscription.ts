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
  paymentDate?: number; // 매월·매년 결제일 (1~31)
  paymentWeekday?: number; // 매주 결제 요일 (0=일요일 … 6=토요일)
  paymentMethod?: string;
  imageUrl?: string;
  color?: string; // 구독 카드 색상
  icon?: string; // 아이콘 이름 (lucide-react-native)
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
  paymentDate?: number; // 매월·매년 결제일 (1~31)
  paymentWeekday?: number; // 매주 결제 요일 (0=일요일 … 6=토요일)
  paymentMethod?: string;
  imageUrl?: string;
  color?: string; // 구독 카드 색상
  icon?: string; // 아이콘 이름 (lucide-react-native)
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
  price: number;
  currency?: string;
  isFailed?: boolean; // OCR 실패 여부
}

/**
 * 리뷰 화면의 구독 항목
 */
export interface ReviewItem extends ParsedSubscription {
  id: string; // 임시 ID (리스트 렌더링용)
  isEditing: boolean;
  hasError: boolean;
}

/**
 * 배치 저장 결과
 */
export interface BulkSaveResult {
  success: boolean;
  savedCount: number;
  failedCount: number;
  failedItems?: ReviewItem[];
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
