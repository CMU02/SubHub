// Sentry 초기화 옵션. RN 모듈을 불러오지 않아 bun test로 확인함 (services/__tests__/sentryOptions.test.ts)
// - DSN이 설정된 릴리스 빌드에서만 켬
// - 개인정보 보호: 기본 PII 전송 끔, 세션 리플레이·성능 추적 미사용
// - 앱이 보내는 요청(인기 서비스 목록, OCR, 환율)에 sentry-trace·baggage 헤더를 붙이지 않음
//   tracesSampleRate는 0이라도 숫자면 추적 통합이 설치되고, 그 통합은 모든 주소에 추적 헤더를 붙이므로 아예 넣지 않음
import type { ReactNativeOptions } from "@sentry/react-native";

type BuildSentryOptionsInput = {
  dsn: string | undefined;
  isDev: boolean;
};

export const buildSentryOptions = ({
  dsn,
  isDev,
}: BuildSentryOptionsInput): ReactNativeOptions => ({
  dsn,
  enabled: !!dsn && !isDev,
  environment: isDev ? "development" : "production",
  sendDefaultPii: false,
  enableAutoPerformanceTracing: false,
  tracePropagationTargets: [],
});
