# Supabase 설정 가이드

이 디렉토리는 SubHub 앱의 Supabase 백엔드 설정 파일들을 포함합니다.

## 디렉토리 구조

```
supabase/
├── migrations/                    # 데이터베이스 마이그레이션 파일
│   ├── 20251017000001_create_user_agreements.sql
│   ├── 20251017000002_create_subscriptions.sql
│   └── 20251017000003_create_storage_bucket.sql
├── STORAGE_SETUP.md              # Storage Bucket 설정 가이드
├── GOOGLE_OAUTH_SETUP.md         # Google OAuth 설정 가이드
├── VERIFICATION_RESULTS.md       # 설정 검증 결과
└── README.md                     # 이 파일
```

## 마이그레이션 파일

### 1. create_user_agreements.sql

사용자 약관 동의 기록을 저장하는 테이블을 생성합니다.

**테이블**: `user_agreements`

- 사용자별 약관 동의 기록 저장
- RLS 정책 적용 (사용자는 자신의 기록만 조회/생성 가능)

### 2. create_subscriptions.sql

구독 정보를 저장하는 테이블을 생성합니다.

**테이블**: `subscriptions`

- 구독 서비스 정보 저장 (서비스명, 가격, 결제 주기 등)
- RLS 정책 적용 (사용자는 자신의 구독만 CRUD 가능)
- 외래 키로 auth.users 참조

### 3. create_storage_bucket.sql

이미지 파일을 저장하는 Storage Bucket을 생성합니다.

**버킷**: `subscription_images`

- Public 버킷 (URL로 이미지 조회 가능)
- 파일 크기 제한: 5MB
- 허용 파일 형식: JPEG, PNG, WebP
- Storage 정책 적용 (인증된 사용자만 업로드, 모든 사용자 조회 가능)

## 마이그레이션 적용 방법

### 방법 1: Supabase MCP (권장 - Kiro 사용 시)

Kiro IDE에서 Supabase MCP 도구를 사용하여 마이그레이션을 적용할 수 있습니다:

```typescript
// 마이그레이션 파일 내용을 읽어서 적용
mcp_Supabase_SubHub_apply_migration({
  name: "create_subscriptions",
  query: "-- SQL 내용 --",
});
```

**장점:**

- IDE 내에서 직접 실행 가능
- 자동으로 마이그레이션 기록 관리
- 즉시 결과 확인 가능

**사용 가이드:** `.kiro/steering/supabase-mcp.md` 참조

### 방법 2: Supabase Dashboard

1. [Supabase Dashboard](https://app.supabase.com) 로그인
2. 프로젝트 선택
3. **SQL Editor** 메뉴 선택
4. **New query** 클릭
5. 마이그레이션 파일 내용을 순서대로 복사하여 실행:
   - `20251017000001_create_user_agreements.sql`
   - `20251017000002_create_subscriptions.sql`
   - `20251017000003_create_storage_bucket.sql`

### 방법 3: Supabase CLI

```bash
# Supabase CLI 설치
npm install -g supabase

# 프로젝트 연결
supabase link --project-ref your-project-ref

# 마이그레이션 적용
supabase db push
```

## Supabase MCP 도구

Kiro IDE에서 Supabase 작업을 수행할 때는 Supabase MCP 도구를 사용하는 것이 권장됩니다.

### 주요 기능

- **데이터베이스 마이그레이션**: `apply_migration`
- **SQL 쿼리 실행**: `execute_sql`
- **테이블 목록 조회**: `list_tables`
- **마이그레이션 목록**: `list_migrations`
- **로그 확인**: `get_logs` (auth, storage, postgres 등)
- **보안 권고사항**: `get_advisors` (RLS 누락 등 확인)
- **TypeScript 타입 생성**: `generate_typescript_types`

### 사용 예시

```typescript
// 테이블 목록 확인
mcp_Supabase_SubHub_list_tables({ schemas: ["public"] });

// 보안 권고사항 확인 (RLS 누락 등)
mcp_Supabase_SubHub_get_advisors({ type: "security" });

// Storage 로그 확인
mcp_Supabase_SubHub_get_logs({ service: "storage" });
```

**자세한 가이드:** `.kiro/steering/supabase-mcp.md` 참조

## 환경 변수 설정

`.env.local` 파일에 다음 환경 변수를 추가하세요:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

**주의**: `.env.local` 파일은 `.gitignore`에 포함되어 있어 버전 관리에서 제외됩니다.

## Google OAuth 설정

Google SSO(Single Sign-On) 로그인을 활성화하려면 추가 설정이 필요합니다:

1. Google Cloud Console에서 OAuth 2.0 클라이언트 ID 생성
2. Supabase Dashboard에서 Google Provider 활성화
3. Client ID와 Secret 입력

**자세한 가이드**: [GOOGLE_OAUTH_SETUP.md](./GOOGLE_OAUTH_SETUP.md) 참조

## 검증

설정이 올바르게 완료되었는지 확인하려면:

1. **데이터베이스 테이블 확인**

   - Supabase Dashboard > Table Editor
   - `user_agreements`, `subscriptions` 테이블 확인

2. **RLS 정책 확인**

   - 각 테이블의 Policies 탭에서 정책 확인

3. **Storage Bucket 확인**
   - Supabase Dashboard > Storage
   - `subscription_images` 버킷 확인
   - 버킷 설정 및 정책 확인

자세한 검증 결과는 `VERIFICATION_RESULTS.md` 파일을 참조하세요.

## 문제 해결

### 마이그레이션 실패

- 이미 테이블이나 정책이 존재하는 경우 `ON CONFLICT` 또는 `IF NOT EXISTS` 구문으로 처리됩니다
- 오류 메시지를 확인하고 필요시 기존 객체를 삭제 후 재실행

### 환경 변수 오류

- `.env.local` 파일이 프로젝트 루트에 있는지 확인
- 환경 변수 이름이 `EXPO_PUBLIC_` 접두사로 시작하는지 확인
- 앱을 재시작하여 환경 변수 로드

### Storage 업로드 실패

- 파일 크기가 5MB 이하인지 확인
- 파일 형식이 JPEG, PNG, WebP 중 하나인지 확인
- 사용자가 인증되었는지 확인
- 파일 경로가 `{user_uuid}/...` 형식인지 확인

## 참고 문서

- [Supabase 공식 문서](https://supabase.com/docs)
- [Storage 가이드](./STORAGE_SETUP.md)
- [Google OAuth 설정 가이드](./GOOGLE_OAUTH_SETUP.md)
- [검증 결과](./VERIFICATION_RESULTS.md)
- [Design Document](../.kiro/specs/supabase-auth-database/design.md)
- [Requirements Document](../.kiro/specs/supabase-auth-database/requirements.md)
