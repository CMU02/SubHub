# Supabase 설정 가이드

이 디렉토리는 SubHub 앱의 Supabase 백엔드 설정 파일들을 포함합니다.

## 디렉토리 구조

```
supabase/
├── FEATURES.md                   # 앱 기능 및 사용자 플로우 문서
└── README.md                     # 이 파일
```

## 환경 변수 설정

`.env.local` 파일에 다음 환경 변수를 추가하세요:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

**주의**: `.env.local` 파일은 `.gitignore`에 포함되어 있어 버전 관리에서 제외됩니다.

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

## 데이터베이스 스키마

### user_agreements 테이블

사용자 약관 동의 기록을 저장합니다.

```sql
CREATE TABLE user_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  agreed_at TIMESTAMPTZ DEFAULT NOW(),
  agreement_version TEXT NOT NULL
);
```

### subscriptions 테이블

구독 정보를 저장합니다.

```sql
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  service_name TEXT NOT NULL,
  category TEXT,
  price NUMERIC NOT NULL,
  currency TEXT NOT NULL DEFAULT 'KRW',
  billing_cycle TEXT NOT NULL,
  payment_date INTEGER NOT NULL,
  payment_method TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Storage Bucket

**버킷명**: `subscription_images`

- Public 버킷 (URL로 이미지 조회 가능)
- 파일 크기 제한: 5MB
- 허용 파일 형식: JPEG, PNG, WebP
- Storage 정책: 인증된 사용자만 업로드, 모든 사용자 조회 가능

## Row Level Security (RLS)

모든 테이블에 RLS가 활성화되어 있으며, 사용자는 자신의 데이터만 접근할 수 있습니다.

### user_agreements 정책

- `user_agreements_select_policy`: 자신의 동의 기록만 조회
- `user_agreements_insert_policy`: 자신의 동의 기록만 생성

### subscriptions 정책

- `subscriptions_select_policy`: 자신의 구독만 조회
- `subscriptions_insert_policy`: 자신의 구독만 생성
- `subscriptions_update_policy`: 자신의 구독만 수정
- `subscriptions_delete_policy`: 자신의 구독만 삭제

## 마이그레이션 적용 방법

### 방법 1: Supabase MCP (권장 - Kiro 사용 시)

```typescript
// 마이그레이션 파일 내용을 읽어서 적용
mcp_Supabase_SubHub_apply_migration({
  name: "create_subscriptions",
  query: "-- SQL 내용 --",
});
```

### 방법 2: Supabase Dashboard

1. [Supabase Dashboard](https://app.supabase.com) 로그인
2. 프로젝트 선택
3. **SQL Editor** 메뉴 선택
4. **New query** 클릭
5. SQL 쿼리 실행

### 방법 3: Supabase CLI

```bash
# Supabase CLI 설치
npm install -g supabase

# 프로젝트 연결
supabase link --project-ref your-project-ref

# 마이그레이션 적용
supabase db push
```

## 검증

설정이 올바르게 완료되었는지 확인하려면:

1. **데이터베이스 테이블 확인**

   ```typescript
   mcp_Supabase_SubHub_list_tables({ schemas: ["public"] });
   ```

2. **RLS 정책 확인**

   ```typescript
   mcp_Supabase_SubHub_execute_sql({
     query:
       "SELECT * FROM pg_policies WHERE tablename IN ('user_agreements', 'subscriptions');",
   });
   ```

3. **Storage Bucket 확인**

   ```typescript
   mcp_Supabase_SubHub_execute_sql({
     query: "SELECT * FROM storage.buckets WHERE name = 'subscription_images';",
   });
   ```

4. **보안 권고사항 확인**
   ```typescript
   mcp_Supabase_SubHub_get_advisors({ type: "security" });
   ```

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
- [기능 문서](./FEATURES.md) - 앱의 주요 기능 및 사용자 플로우
- [Supabase MCP 가이드](../.kiro/steering/supabase-mcp.md)
- [Design Document](../.kiro/specs/supabase-auth-database/design.md)
- [Requirements Document](../.kiro/specs/supabase-auth-database/requirements.md)
- [Tasks Document](../.kiro/specs/supabase-auth-database/tasks.md)
