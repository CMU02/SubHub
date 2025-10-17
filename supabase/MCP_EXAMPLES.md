# Supabase MCP 사용 예시

이 문서는 Kiro IDE에서 Supabase MCP 도구를 사용하는 실제 예시를 제공합니다.

## 기본 작업

### 1. 프로젝트 정보 확인

```typescript
// 프로젝트 URL 확인
mcp_Supabase_SubHub_get_project_url();
// 결과: "https://xrbzpwnfakuikwrcqhvg.supabase.co"

// Anon Key 확인
mcp_Supabase_SubHub_get_anon_key();
```

### 2. 데이터베이스 구조 확인

```typescript
// 모든 테이블 목록 조회
mcp_Supabase_SubHub_list_tables({ schemas: ["public"] });

// 특정 스키마의 테이블만 조회
mcp_Supabase_SubHub_list_tables({ schemas: ["public", "auth"] });

// 마이그레이션 목록 확인
mcp_Supabase_SubHub_list_migrations();

// 설치된 확장 기능 확인
mcp_Supabase_SubHub_list_extensions();
```

## 마이그레이션 작업

### 3. 새로운 테이블 생성

```typescript
mcp_Supabase_SubHub_apply_migration({
  name: "create_subscriptions",
  query: `
    -- 구독 정보 테이블 생성
    CREATE TABLE IF NOT EXISTS subscriptions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
      service_name TEXT NOT NULL,
      price DECIMAL(10, 2) NOT NULL,
      billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
      next_billing_date DATE NOT NULL,
      image_url TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    -- RLS 활성화
    ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

    -- 사용자는 자신의 구독만 조회 가능
    CREATE POLICY "Users can view own subscriptions"
    ON subscriptions
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

    -- 사용자는 자신의 구독만 생성 가능
    CREATE POLICY "Users can create own subscriptions"
    ON subscriptions
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

    -- 사용자는 자신의 구독만 수정 가능
    CREATE POLICY "Users can update own subscriptions"
    ON subscriptions
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

    -- 사용자는 자신의 구독만 삭제 가능
    CREATE POLICY "Users can delete own subscriptions"
    ON subscriptions
    FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);
  `,
});
```

### 4. Storage Bucket 생성

```typescript
mcp_Supabase_SubHub_apply_migration({
  name: "create_storage_bucket",
  query: `
    -- subscription_images 버킷 생성
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'subscription_images',
      'subscription_images',
      true,
      5242880, -- 5MB
      ARRAY['image/jpeg', 'image/png', 'image/webp']
    )
    ON CONFLICT (id) DO NOTHING;

    -- 인증된 사용자만 업로드 가능
    CREATE POLICY "Authenticated users can upload images"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'subscription_images' 
      AND auth.uid()::text = (storage.foldername(name))[1]
    );

    -- 모든 사용자가 조회 가능
    CREATE POLICY "Public can view images"
    ON storage.objects
    FOR SELECT
    TO public
    USING (bucket_id = 'subscription_images');
  `,
});
```

## 데이터 조회 및 조작

### 5. 데이터 조회

```typescript
// 모든 구독 조회
mcp_Supabase_SubHub_execute_sql({
  query: "SELECT * FROM subscriptions LIMIT 10;",
});

// 특정 사용자의 구독 조회
mcp_Supabase_SubHub_execute_sql({
  query: `
    SELECT id, service_name, price, billing_cycle, next_billing_date
    FROM subscriptions
    WHERE user_id = 'user-uuid-here'
    ORDER BY created_at DESC;
  `,
});

// 월별 구독 비용 합계
mcp_Supabase_SubHub_execute_sql({
  query: `
    SELECT 
      user_id,
      SUM(CASE WHEN billing_cycle = 'monthly' THEN price ELSE price / 12 END) as monthly_total
    FROM subscriptions
    GROUP BY user_id;
  `,
});
```

### 6. 테이블 구조 확인

```typescript
// 테이블 컬럼 정보 확인
mcp_Supabase_SubHub_execute_sql({
  query: `
    SELECT column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_name = 'subscriptions'
    ORDER BY ordinal_position;
  `,
});

// 외래 키 확인
mcp_Supabase_SubHub_execute_sql({
  query: `
    SELECT
      tc.constraint_name,
      tc.table_name,
      kcu.column_name,
      ccu.table_name AS foreign_table_name,
      ccu.column_name AS foreign_column_name
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_name = 'subscriptions';
  `,
});
```

## 보안 및 정책 확인

### 7. RLS 정책 확인

```typescript
// 특정 테이블의 RLS 정책 확인
mcp_Supabase_SubHub_execute_sql({
  query: `
    SELECT 
      schemaname,
      tablename,
      policyname,
      permissive,
      roles,
      cmd,
      qual,
      with_check
    FROM pg_policies
    WHERE tablename = 'subscriptions'
    ORDER BY policyname;
  `,
});

// Storage 정책 확인
mcp_Supabase_SubHub_execute_sql({
  query: `
    SELECT 
      schemaname,
      tablename,
      policyname,
      roles,
      cmd
    FROM pg_policies
    WHERE tablename = 'objects'
      AND schemaname = 'storage'
    ORDER BY policyname;
  `,
});
```

### 8. 보안 권고사항 확인

```typescript
// 보안 권고사항 확인 (RLS 누락, 취약한 정책 등)
mcp_Supabase_SubHub_get_advisors({
  type: "security",
});

// 성능 권고사항 확인 (인덱스 누락 등)
mcp_Supabase_SubHub_get_advisors({
  type: "performance",
});
```

## Storage 작업

### 9. Storage Bucket 확인

```typescript
// 모든 버킷 목록 조회
mcp_Supabase_SubHub_execute_sql({
  query: `
    SELECT id, name, public, file_size_limit, allowed_mime_types
    FROM storage.buckets;
  `,
});

// 특정 버킷의 파일 목록 조회
mcp_Supabase_SubHub_execute_sql({
  query: `
    SELECT name, bucket_id, created_at, updated_at, metadata
    FROM storage.objects
    WHERE bucket_id = 'subscription_images'
    ORDER BY created_at DESC
    LIMIT 20;
  `,
});

// 사용자별 Storage 사용량 확인
mcp_Supabase_SubHub_execute_sql({
  query: `
    SELECT 
      (storage.foldername(name))[1] as user_id,
      COUNT(*) as file_count,
      SUM((metadata->>'size')::bigint) as total_size_bytes
    FROM storage.objects
    WHERE bucket_id = 'subscription_images'
    GROUP BY (storage.foldername(name))[1];
  `,
});
```

## 로그 및 모니터링

### 10. 서비스 로그 확인

```typescript
// Auth 서비스 로그 (로그인, 회원가입 등)
mcp_Supabase_SubHub_get_logs({
  service: "auth",
});

// Storage 서비스 로그 (파일 업로드, 다운로드 등)
mcp_Supabase_SubHub_get_logs({
  service: "storage",
});

// Postgres 로그 (쿼리 실행 등)
mcp_Supabase_SubHub_get_logs({
  service: "postgres",
});

// API 로그 (REST API 호출 등)
mcp_Supabase_SubHub_get_logs({
  service: "api",
});
```

## TypeScript 타입 생성

### 11. 데이터베이스 타입 자동 생성

```typescript
// 현재 데이터베이스 스키마에서 TypeScript 타입 생성
mcp_Supabase_SubHub_generate_typescript_types();

// 생성된 타입을 types/supabase.ts 파일에 저장하여 사용
```

생성된 타입 사용 예시:

```typescript
import { Database } from "./types/supabase";

type Subscription = Database["public"]["Tables"]["subscriptions"]["Row"];
type SubscriptionInsert =
  Database["public"]["Tables"]["subscriptions"]["Insert"];
type SubscriptionUpdate =
  Database["public"]["Tables"]["subscriptions"]["Update"];

// Supabase 클라이언트에 타입 적용
const supabase = createClient<Database>(url, key);

// 타입 안전한 쿼리
const { data, error } = await supabase
  .from("subscriptions")
  .select("*")
  .returns<Subscription[]>();
```

## 문제 해결

### 12. 마이그레이션 충돌 해결

```typescript
// 기존 정책 삭제
mcp_Supabase_SubHub_execute_sql({
  query: `
    DROP POLICY IF EXISTS "Users can view own subscriptions" ON subscriptions;
  `,
});

// 새로운 정책 생성
mcp_Supabase_SubHub_apply_migration({
  name: "recreate_subscription_policies",
  query: `
    CREATE POLICY "Users can view own subscriptions"
    ON subscriptions
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);
  `,
});
```

### 13. 데이터 정리

```typescript
// 테스트 데이터 삭제
mcp_Supabase_SubHub_execute_sql({
  query: `
    DELETE FROM subscriptions
    WHERE service_name LIKE 'test_%';
  `,
});

// 오래된 파일 삭제 (Storage)
mcp_Supabase_SubHub_execute_sql({
  query: `
    DELETE FROM storage.objects
    WHERE bucket_id = 'subscription_images'
      AND created_at < NOW() - INTERVAL '30 days';
  `,
});
```

## 베스트 프랙티스

### DDL 작업은 항상 apply_migration 사용

```typescript
// ✅ 올바른 방법
mcp_Supabase_SubHub_apply_migration({
  name: "add_column_to_subscriptions",
  query: "ALTER TABLE subscriptions ADD COLUMN notes TEXT;",
});

// ❌ 잘못된 방법
mcp_Supabase_SubHub_execute_sql({
  query: "ALTER TABLE subscriptions ADD COLUMN notes TEXT;",
});
```

### 정기적으로 보안 권고사항 확인

```typescript
// 마이그레이션 후 항상 실행
mcp_Supabase_SubHub_get_advisors({ type: "security" });
mcp_Supabase_SubHub_get_advisors({ type: "performance" });
```

### 로그를 통한 디버깅

```typescript
// 문제 발생 시 관련 서비스 로그 확인
mcp_Supabase_SubHub_get_logs({ service: "auth" });
mcp_Supabase_SubHub_get_logs({ service: "storage" });
```

## 참고 자료

- Supabase MCP 가이드: `.kiro/steering/supabase-mcp.md`
- Supabase 설정 가이드: `supabase/README.md`
- Storage 설정 가이드: `supabase/STORAGE_SETUP.md`
- Design Document: `.kiro/specs/supabase-auth-database/design.md`
