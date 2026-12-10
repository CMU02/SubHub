// Worker 바인딩 (wrangler.jsonc와 맞춤)
import type { AiRunner } from "./ocrAnalyze";

export type Bindings = {
  DB: D1Database;
  /** Workers AI. 쓰는 부분만 타입으로 둠 */
  AI: AiRunner;
  /** IP별 OCR 요청 제한 (60초에 10회) */
  OCR_LIMITER: RateLimit;
  /** 쉼표로 구분한 모델 목록. 앞에서부터 시도함 */
  OCR_MODELS: string;
  /** 하루(UTC) OCR 요청 상한. 숫자 문자열 */
  OCR_DAILY_LIMIT: string;
};
