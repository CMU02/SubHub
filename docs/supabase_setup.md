# Supabase 설정 가이드

이 문서는 SubHub 앱의 백엔드인 Supabase 프로젝트를 설정하는 방법을 안내합니다.

## 1. Supabase 프로젝트 생성

### 1.1 계정 생성 및 프로젝트 생성

1. [Supabase](https://supabase.com)에 접속합니다
2. "Start your project" 버튼을 클릭하여 계정을 생성합니다
3. 로그인 후 "New Project" 버튼을 클릭합니다
4. 다음 정보를 입력합니다:
   - **Name**: SubHub (또는 원하는 이름)
   - **Database Password**: 강력한 비밀번호 (안전하게 보관하세요)
   - **Region**: 가장 가까운 리전 선택 (예: Northeast Asia (Seoul))
   - **Pricing Plan**: Free (개발용)
5. "Create new project" 버튼을 클릭합니다
6. 프로젝트 생성이 완료될 때까지 기다립니다 (약 2분 소요)

### 1.2 프로젝트 URL 및 API 키 확인

1. 프로젝트 Dashboard에서 좌측 메뉴의 "Settings" > "API"로 이동합니다
2. 다음 정보를 복사하여 `.env.local` 파일에 저장합니다:
   - **Project URL**: `EXPO_PUBLIC_SUPABASE_URL`
   - **anon public key**: `EXPO_PUBLIC_SUPABASE_ANON_KEY`

## 2. 데이터베이스 스키마 생성

### 2.1 SQL Editor 접속

1. Supabase Dashboard에서 좌측 메뉴의 "SQL Editor"를 클릭합니다
2. "New query" 버튼을 클릭하여 새 쿼리를 생성합니다

### 2.2 user_agreements 테이블 생성

다음 SQL을 실행하여 사용자 약관 동의 테이블을 생성합니다:

```sql
-- user_agreements 테이블 생성
CREATE TABLE IF NOT EXISTS user_agreements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agreed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  agreement_version TEXT NOT NULL,
  UNIQUE(user_id, agreement_version)
);

-- 인덱스 생성 (성능 최적화)
CREATE INDEX IF NOT EXISTS idx_user_agreements_user_id
  ON user_agreements(user_id);

-- 테이블 코멘트 추가
COMMENT ON TABLE user_agreements IS '사용자 약관 동의 기록';
COMMENT ON COLUMN user_agreements.id IS '고유 식별자';
COMMENT ON COLUMN user_agreements.user_id IS '사용자 ID (auth.users 참조)';
COMMENT ON COLUMN user_agreements.agreed_at IS '동의 시간';
COMMENT ON COLUMN user_agreements.agreement_version IS '약관 버전 (예: v1.0)';
```

### 2.3 subscriptions 테이블 생성

다음 SQL을 실행하여 구독 정보 테이블을 생성합니다:

```sql
-- subscriptions 테이블 생성
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_name TEXT NOT NULL,
  category TEXT,
  price NUMERIC(10, 2) NOT NULL CHECK (price > 0),
  currency TEXT NOT NULL DEFAULT 'KRW',
  billing_cycle TEXT NOT NULL DEFAULT 'monthly',
  payment_date INTEGER CHECK (payment_date >= 1 AND payment_date <= 31),
  payment_method TEXT,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 인덱스 생성 (성능 최적화)
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id
  ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_created_at
  ON subscriptions(created_at DESC);

-- 테이블 코멘트 추가
COMMENT ON TABLE subscriptions IS '사용자의 구독 서비스 정보를 저장하는 테이블';
COMMENT ON COLUMN subscriptions.id IS '구독 고유 ID';
COMMENT ON COLUMN subscriptions.user_id IS '구독을 소유한 사용자 ID';
COMMENT ON COLUMN subscriptions.service_name IS '구독 서비스 이름 (예: Netflix, 유튜브 프리미엄)';
COMMENT ON COLUMN subscriptions.category IS '카테고리 (예: 스트리밍, 클라우드)';
COMMENT ON COLUMN subscriptions.price IS '구독 요금 (원 단위, 양수만 허용)';
COMMENT ON COLUMN subscriptions.currency IS '통화 (기본값: KRW)';
COMMENT ON COLUMN subscriptions.billing_cycle IS '결제 주기 (예: monthly, yearly)';
COMMENT ON COLUMN subscriptions.payment_date IS '결제일 (1-31)';
COMMENT ON COLUMN subscriptions.payment_method IS '결제 수단';
COMMENT ON COLUMN subscriptions.image_url IS '이미지 URL';
```

## 3. Row Level Security (RLS) 정책 설정

보안을 위해 RLS 정책을 설정하여 사용자가 자신의 데이터만 접근할 수 있도록 합니다.

### 3.1 user_agreements 테이블 RLS 설정

```sql
-- RLS 활성화
ALTER TABLE user_agreements ENABLE ROW LEVEL SECURITY;

-- SELECT 정책: 사용자는 자신의 약관 동의 기록만 조회 가능
CREATE POLICY "Users can view own agreements"
  ON user_agreements FOR SELECT
  USING (auth.uid() = user_id);

-- INSERT 정책: 사용자는 자신의 user_id로만 약관 동의 기록 생성 가능
CREATE POLICY "Users can insert own agreements"
  ON user_agreements FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

### 3.2 subscriptions 테이블 RLS 설정

```sql
-- RLS 활성화
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- SELECT 정책: 사용자는 자신의 구독만 조회 가능
CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  USING (auth.uid() = user_id);

-- INSERT 정책: 사용자는 자신의 user_id로만 구독 생성 가능
CREATE POLICY "Users can insert own subscriptions"
  ON subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE 정책: 사용자는 자신의 구독만 수정 가능
CREATE POLICY "Users can update own subscriptions"
  ON subscriptions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- DELETE 정책: 사용자는 자신의 구독만 삭제 가능
CREATE POLICY "Users can delete own subscriptions"
  ON subscriptions FOR DELETE
  USING (auth.uid() = user_id);
```

## 4. 설정 검증

### 4.1 테이블 생성 확인

1. Supabase Dashboard에서 "Table Editor"로 이동합니다
2. `user_agreements`와 `subscriptions` 테이블이 생성되었는지 확인합니다

### 4.2 RLS 정책 확인

다음 SQL을 실행하여 RLS 정책이 올바르게 설정되었는지 확인합니다:

```sql
-- RLS 활성화 여부 확인
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('user_agreements', 'subscriptions');

-- 정책 목록 확인
SELECT schemaname, tablename, policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

## 5. 인증 설정

### 5.1 이메일 인증 활성화

1. Supabase Dashboard에서 "Authentication" > "Providers"로 이동합니다
2. "Email" 제공자가 기본적으로 활성화되어 있는지 확인합니다
3. 필요시 "Enable Email Confirmations"를 활성화합니다 (선택사항)

### 5.2 Google OAuth 설정

Google 로그인을 사용하려면 [Google OAuth 설정 가이드](google_oauth_setup.md)를 참조하세요.

## 문제 해결

### 테이블 생성 실패

**오류**: `relation "user_agreements" already exists`

**해결 방법**: 테이블이 이미 존재합니다. `CREATE TABLE IF NOT EXISTS`를 사용하거나 기존 테이블을 삭제 후 재생성하세요.

### RLS 정책 생성 실패

**오류**: `policy "Users can view own agreements" for table "user_agreements" already exists`

**해결 방법**: 정책이 이미 존재합니다. 기존 정책을 삭제 후 재생성하거나 무시하세요.

```sql
-- 기존 정책 삭제
DROP POLICY IF EXISTS "Users can view own agreements" ON user_agreements;
```

### 외래 키 제약 조건 오류

**오류**: `insert or update on table "subscriptions" violates foreign key constraint`

**해결 방법**: `user_id`가 `auth.users` 테이블에 존재하는 유효한 사용자 ID인지 확인하세요.

## 다음 단계

Supabase 데이터베이스 설정이 완료되었다면:

1. [Supabase Storage 설정](supabase_storage.md)으로 이동하여 이미지 업로드 기능을 설정하세요
2. [개발 가이드](development_guide.md)를 참조하여 앱을 실행하세요
