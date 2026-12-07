import { describe, expect, test } from "bun:test";
import { buildSentryOptions } from "../sentryOptions";

const DSN = "https://key@example.ingest.sentry.io/1";

describe("buildSentryOptions", () => {
  test("어떤 요청에도 sentry-trace·baggage 헤더를 붙이지 않음", () => {
    const options = buildSentryOptions({ dsn: DSN, isDev: false });
    expect(options.tracePropagationTargets).toEqual([]);
  });

  test("성능 추적을 켜지 않음 (tracesSampleRate가 숫자면 0이어도 추적 통합이 설치됨)", () => {
    const options = buildSentryOptions({ dsn: DSN, isDev: false });
    expect(options.tracesSampleRate).toBeUndefined();
    expect(options.tracesSampler).toBeUndefined();
    expect(options.enableAutoPerformanceTracing).toBe(false);
  });

  test("기본 PII를 보내지 않음", () => {
    const options = buildSentryOptions({ dsn: DSN, isDev: false });
    expect(options.sendDefaultPii).toBe(false);
  });

  test("DSN이 있는 릴리스 빌드에서만 켬", () => {
    expect(buildSentryOptions({ dsn: DSN, isDev: false }).enabled).toBe(true);
    expect(buildSentryOptions({ dsn: DSN, isDev: true }).enabled).toBe(false);
    expect(buildSentryOptions({ dsn: undefined, isDev: false }).enabled).toBe(false);
    expect(buildSentryOptions({ dsn: "", isDev: false }).enabled).toBe(false);
  });

  test("환경 이름은 빌드 종류를 따름", () => {
    expect(buildSentryOptions({ dsn: undefined, isDev: true }).environment).toBe("development");
    expect(buildSentryOptions({ dsn: undefined, isDev: false }).environment).toBe("production");
  });
});
