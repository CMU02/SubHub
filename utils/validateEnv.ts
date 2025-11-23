/**
 * 환경 변수 검증 유틸리티
 * 앱 시작 시 필수 환경 변수가 설정되었는지 확인합니다 (Requirement 1.3)
 */

interface EnvValidationResult {
  isValid: boolean;
  missingVars: string[];
  errorMessage?: string;
}

/**
 * 필수 환경 변수 목록
 */
const REQUIRED_ENV_VARS = {
  EXPO_PUBLIC_SUPABASE_URL: "Supabase 프로젝트 URL",
  EXPO_PUBLIC_SUPABASE_ANON_KEY: "Supabase Anon Key",
} as const;

/**
 * 환경 변수를 검증하고 결과를 반환합니다
 */
export function validateEnvironmentVariables(): EnvValidationResult {
  const missingVars: string[] = [];

  // 각 필수 환경 변수 확인
  Object.entries(REQUIRED_ENV_VARS).forEach(([key, description]) => {
    const value = process.env[key];
    if (!value || value.trim() === "") {
      missingVars.push(`${key} (${description})`);
    }
  });

  // 검증 결과 반환
  if (missingVars.length > 0) {
    const errorMessage = `
⚠️ 필수 환경 변수가 설정되지 않았습니다

누락된 환경 변수:
${missingVars.map((v) => `  - ${v}`).join("\n")}

해결 방법:
1. 프로젝트 루트에 .env.local 파일을 생성하세요
2. 다음 환경 변수를 추가하세요:

EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

3. Supabase Dashboard (Settings > API)에서 값을 확인하세요
4. 앱을 다시 시작하세요

자세한 내용은 README.md의 "환경 변수 설정" 섹션을 참조하세요.
    `.trim();

    return {
      isValid: false,
      missingVars,
      errorMessage,
    };
  }

  return {
    isValid: true,
    missingVars: [],
  };
}

/**
 * 환경 변수 검증을 수행하고 실패 시 콘솔에 오류를 출력합니다
 * @returns 검증 성공 여부
 */
export function checkEnvironmentVariables(): boolean {
  const result = validateEnvironmentVariables();

  if (!result.isValid) {
    console.error(result.errorMessage);
    return false;
  }

  console.log("✅ 환경 변수 검증 완료");
  return true;
}
