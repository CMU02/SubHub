# Design Document

## Overview

이 문서는 SubHub 앱에 Supabase 백엔드를 통합하여 사용자 인증 및 데이터 관리 기능을 구현하는 설계를 정의합니다. 주요 목표는 다음과 같습니다:

1. 안전하고 확장 가능한 사용자 인증 시스템 구축
2. 구독 정보를 저장하고 관리할 수 있는 데이터베이스 스키마 설계
3. 이미지 업로드 및 저장을 위한 스토리지 시스템 구현
4. 사용자 데이터 보안을 위한 RLS 정책 적용

### Technology Stack

- **Backend**: Supabase (PostgreSQL + Auth + Storage)
- **Frontend**: React Native (Expo SDK 54)
- **State Management**: React Context API
- **Local Storage**: AsyncStorage
- **Authentication**: Supabase Auth (Email + Google OAuth)
- **Database**: PostgreSQL with Row Level Security
- **File Storage**: Supabase Storage

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     React Native App                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Auth UI    │  │  Subscription│  │   Storage    │      │
│  │   Screens    │  │     UI       │  │   Upload     │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │              │
│  ┌──────▼──────────────────▼──────────────────▼───────┐    │
│  │           AuthContext & SupabaseClient              │    │
│  └──────┬──────────────────┬──────────────────┬───────┘    │
│         │                  │                  │              │
└─────────┼──────────────────┼──────────────────┼──────────────┘
          │                  │                  │
          │   Supabase API   │                  │
          ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────────────┐
│                      Supabase Backend                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Auth        │  │  PostgreSQL  │  │  Storage     │      │
│  │  Service     │  │  Database    │  │  Buckets     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

### Component Architecture

```
App.tsx
  └─ FontLoader
      └─ SafeAreaProvider
          └─ ThemeProvider
              └─ AuthProvider (NEW)
                  └─ AppNaviContainer
                      ├─ AuthStack (NEW)
                      │   ├─ LoginScreen (NEW)
                      │   └─ SignUpScreen (NEW)
                      └─ MainStack
                          ├─ Home
                          ├─ AddSubscription
                          └─ Settings
```

## Components and Interfaces

### 1. AuthContext (NEW)

사용자 인증 상태를 전역적으로 관리하는 Context Provider입니다.

#### Interface

```typescript
interface User {
  id: string;
  email: string;
  user_metadata?: {
    full_name?: string;
    avatar_url?: string;
  };
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<AuthResponse>;
  signIn: (email: string, password: string) => Promise<AuthResponse>;
  signInWithGoogle: () => Promise<AuthResponse>;
  signOut: () => Promise<void>;
}

interface AuthResponse {
  success: boolean;
  error?: string;
}
```

#### Responsibilities

- Supabase Auth 상태 모니터링
- 로그인/회원가입/로그아웃 메서드 제공
- Session 자동 갱신 처리
- AsyncStorage를 통한 세션 영속성 관리

### 2. LoginScreen (NEW)

사용자 로그인을 위한 화면 컴포넌트입니다.

#### UI Components

- 이메일 입력 필드 (TextInput)
- 비밀번호 입력 필드 (TextInput, secureTextEntry)
- [로그인] 버튼
- [Sign in with Google] 버튼 (Google 브랜딩 가이드라인 준수)
- [회원가입] 링크
- 로딩 인디케이터
- 오류 메시지 표시 영역

#### State Management

```typescript
interface LoginScreenState {
  email: string;
  password: string;
  loading: boolean;
  error: string | null;
}
```

#### Validation Rules

- 이메일: 정규식 `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` 검증
- 비밀번호: 최소 6자 이상

### 3. SignUpScreen (NEW)

사용자 회원가입을 위한 화면 컴포넌트입니다.

#### UI Components

- 이메일 입력 필드
- 비밀번호 입력 필드
- 비밀번호 확인 입력 필드
- 약관 동의 체크박스
- [회원가입] 버튼
- [로그인] 링크
- 로딩 인디케이터
- 오류 메시지 표시 영역

#### State Management

```typescript
interface SignUpScreenState {
  email: string;
  password: string;
  confirmPassword: string;
  agreedToTerms: boolean;
  loading: boolean;
  error: string | null;
}
```

#### Validation Rules

- 이메일: 유효한 형식 검증
- 비밀번호: 최소 6자 이상
- 비밀번호 확인: password와 일치 여부 검증
- 약관 동의: 필수 체크

### 4. SubscriptionService (NEW)

구독 정보 CRUD 작업을 처리하는 서비스 레이어입니다.

#### Interface

```typescript
interface SubscriptionService {
  createSubscription(data: CreateSubscriptionData): Promise<Subscription>;
  getSubscriptions(userId: string): Promise<Subscription[]>;
  updateSubscription(
    id: string,
    data: UpdateSubscriptionData
  ): Promise<Subscription>;
  deleteSubscription(id: string): Promise<void>;
}

interface CreateSubscriptionData {
  serviceName: string;
  category?: string;
  price: number;
  currency: string;
  billingCycle: string;
  paymentDate?: number;
  paymentMethod?: string;
  imageUrl?: string;
}

interface UpdateSubscriptionData extends Partial<CreateSubscriptionData> {}
```

### 5. StorageService (NEW)

이미지 업로드 및 관리를 처리하는 서비스 레이어입니다.

#### Interface

```typescript
interface StorageService {
  uploadImage(file: File, userId: string): Promise<UploadResult>;
  deleteImage(path: string): Promise<void>;
  getPublicUrl(path: string): string;
}

interface UploadResult {
  success: boolean;
  publicUrl?: string;
  path?: string;
  error?: string;
}

interface File {
  uri: string;
  name: string;
  type: string;
}
```

#### File Path Convention

```
subscription_images/
  └─ {user_uuid}/
      └─ {YYYY-MM-DD}_{random_id}/
          └─ {original_filename}
```

예시: `subscription_images/abc123-def456/2025-10-17_xyz789/receipt.jpg`

### 6. UserAgreementService (NEW)

사용자 약관 동의 기록을 관리하는 서비스 레이어입니다.

#### Interface

```typescript
interface UserAgreementService {
  recordAgreement(userId: string, version: string): Promise<void>;
  checkAgreement(userId: string, version: string): Promise<boolean>;
}
```

## Data Models

### Database Schema

#### 1. user_agreements Table

```sql
CREATE TABLE user_agreements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agreed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  agreement_version TEXT NOT NULL,
  UNIQUE(user_id, agreement_version)
);

CREATE INDEX idx_user_agreements_user_id ON user_agreements(user_id);
```

#### 2. subscriptions Table

```sql
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_name TEXT NOT NULL,
  category TEXT,
  price NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'KRW',
  billing_cycle TEXT NOT NULL,
  payment_date INTEGER CHECK (payment_date >= 1 AND payment_date <= 31),
  payment_method TEXT,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_created_at ON subscriptions(created_at DESC);
```

### Row Level Security (RLS) Policies

#### user_agreements Table Policies

```sql
-- Enable RLS
ALTER TABLE user_agreements ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only read their own agreements
CREATE POLICY "Users can view own agreements"
  ON user_agreements
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own agreements
CREATE POLICY "Users can insert own agreements"
  ON user_agreements
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

#### subscriptions Table Policies

```sql
-- Enable RLS
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own subscriptions
CREATE POLICY "Users can view own subscriptions"
  ON subscriptions
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own subscriptions
CREATE POLICY "Users can insert own subscriptions"
  ON subscriptions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own subscriptions
CREATE POLICY "Users can update own subscriptions"
  ON subscriptions
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can delete their own subscriptions
CREATE POLICY "Users can delete own subscriptions"
  ON subscriptions
  FOR DELETE
  USING (auth.uid() = user_id);
```

### Storage Bucket Configuration

#### subscription_images Bucket

```typescript
// Bucket Settings
{
  name: 'subscription_images',
  public: true,
  fileSizeLimit: 5242880, // 5MB in bytes
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp']
}
```

#### Storage Policies

```sql
-- Policy: Authenticated users can upload files
CREATE POLICY "Authenticated users can upload images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'subscription_images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Policy: Users can update their own files
CREATE POLICY "Users can update own images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'subscription_images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Policy: Users can delete their own files
CREATE POLICY "Users can delete own images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'subscription_images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Policy: Public read access
CREATE POLICY "Public can view images"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'subscription_images');
```

## Authentication Flow

### Email Sign Up Flow

```mermaid
sequenceDiagram
    participant User
    participant SignUpScreen
    participant AuthContext
    participant Supabase
    participant UserAgreementService

    User->>SignUpScreen: 이메일, 비밀번호, 약관 동의 입력
    SignUpScreen->>SignUpScreen: 입력 검증
    SignUpScreen->>AuthContext: signUp(email, password)
    AuthContext->>Supabase: auth.signUp()
    Supabase-->>AuthContext: User + Session
    AuthContext->>UserAgreementService: recordAgreement(userId, "v1.0")
    UserAgreementService->>Supabase: INSERT user_agreements
    Supabase-->>UserAgreementService: Success
    AuthContext-->>SignUpScreen: Success
    SignUpScreen->>User: "회원가입 완료" 메시지 표시
    SignUpScreen->>LoginScreen: 로그인 화면으로 이동
```

### Email Sign In Flow

```mermaid
sequenceDiagram
    participant User
    participant LoginScreen
    participant AuthContext
    participant Supabase
    participant MainStack

    User->>LoginScreen: 이메일, 비밀번호 입력
    LoginScreen->>LoginScreen: 입력 검증
    LoginScreen->>AuthContext: signIn(email, password)
    AuthContext->>Supabase: auth.signInWithPassword()
    Supabase-->>AuthContext: Session
    AuthContext->>AsyncStorage: 세션 저장
    AuthContext-->>LoginScreen: Success
    LoginScreen->>MainStack: Home 화면으로 이동
```

### Google SSO Flow

```mermaid
sequenceDiagram
    participant User
    participant LoginScreen
    participant AuthContext
    participant Supabase
    participant Google
    participant MainStack

    User->>LoginScreen: [Sign in with Google] 클릭
    LoginScreen->>AuthContext: signInWithGoogle()
    AuthContext->>Supabase: auth.signInWithOAuth({provider: 'google'})
    Supabase->>Google: OAuth 인증 요청
    Google->>User: 계정 선택 및 권한 동의
    User->>Google: 인증 완료
    Google->>Supabase: Authorization Code
    Supabase->>Supabase: 토큰 교환 및 세션 생성
    Supabase-->>AuthContext: Session
    AuthContext->>AsyncStorage: 세션 저장
    AuthContext-->>LoginScreen: Success
    LoginScreen->>MainStack: Home 화면으로 이동
```

### Session Persistence Flow

```mermaid
sequenceDiagram
    participant App
    participant AuthContext
    participant AsyncStorage
    participant Supabase
    participant MainStack
    participant AuthStack

    App->>AuthContext: 앱 시작
    AuthContext->>AsyncStorage: 저장된 세션 확인
    AsyncStorage-->>AuthContext: Session 데이터
    AuthContext->>Supabase: 세션 유효성 검증

    alt 유효한 세션
        Supabase-->>AuthContext: Valid Session
        AuthContext->>MainStack: Home 화면 표시
    else 무효한 세션
        Supabase-->>AuthContext: Invalid Session
        AuthContext->>AsyncStorage: 세션 삭제
        AuthContext->>AuthStack: Login 화면 표시
    end
```

## Subscription Management Flow

### Create Subscription with Image

```mermaid
sequenceDiagram
    participant User
    participant AddSubscriptionScreen
    participant StorageService
    participant SubscriptionService
    participant Supabase

    User->>AddSubscriptionScreen: 구독 정보 입력 + 이미지 선택
    AddSubscriptionScreen->>AddSubscriptionScreen: 입력 검증
    AddSubscriptionScreen->>StorageService: uploadImage(file, userId)
    StorageService->>StorageService: 파일 크기 검증 (5MB 이하)
    StorageService->>Supabase: storage.upload(path, file)
    Supabase-->>StorageService: Upload Success
    StorageService->>Supabase: storage.getPublicUrl(path)
    Supabase-->>StorageService: Public URL
    StorageService-->>AddSubscriptionScreen: {publicUrl, path}
    AddSubscriptionScreen->>SubscriptionService: createSubscription({...data, imageUrl})
    SubscriptionService->>Supabase: INSERT subscriptions
    Supabase-->>SubscriptionService: Subscription Record
    SubscriptionService-->>AddSubscriptionScreen: Success
    AddSubscriptionScreen->>User: "구독이 추가되었습니다" 메시지
    AddSubscriptionScreen->>Home: Home 화면으로 이동
```

### Delete Subscription with Image

```mermaid
sequenceDiagram
    participant User
    participant HomeScreen
    participant SubscriptionService
    participant StorageService
    participant Supabase

    User->>HomeScreen: 구독 삭제 요청
    HomeScreen->>SubscriptionService: deleteSubscription(id)
    SubscriptionService->>Supabase: SELECT image_url FROM subscriptions WHERE id = ?
    Supabase-->>SubscriptionService: image_url

    alt image_url exists
        SubscriptionService->>StorageService: deleteImage(path)
        StorageService->>Supabase: storage.remove(path)
        Supabase-->>StorageService: Success
    end

    SubscriptionService->>Supabase: DELETE FROM subscriptions WHERE id = ?
    Supabase-->>SubscriptionService: Success
    SubscriptionService-->>HomeScreen: Success
    HomeScreen->>User: "구독이 삭제되었습니다" 메시지
```

## Error Handling

### Error Types and Messages

#### Authentication Errors

| Error Code            | 한국어 메시지                                     | 처리 방법              |
| --------------------- | ------------------------------------------------- | ---------------------- |
| `invalid_credentials` | "이메일 또는 비밀번호가 올바르지 않습니다"        | 사용자에게 재입력 요청 |
| `email_exists`        | "이미 가입된 이메일입니다"                        | 로그인 화면으로 안내   |
| `weak_password`       | "비밀번호는 최소 6자 이상이어야 합니다"           | 비밀번호 재입력 요청   |
| `invalid_email`       | "유효한 이메일 주소를 입력해주세요"               | 이메일 형식 검증       |
| `network_error`       | "네트워크 연결을 확인해주세요"                    | 재시도 버튼 제공       |
| `oauth_error`         | "Google 로그인에 실패했습니다. 다시 시도해주세요" | 재시도 버튼 제공       |

#### Database Errors

| Error Code          | 한국어 메시지                                   | 처리 방법        |
| ------------------- | ----------------------------------------------- | ---------------- |
| `permission_denied` | "접근 권한이 없습니다"                          | 로그인 상태 확인 |
| `not_found`         | "요청한 데이터를 찾을 수 없습니다"              | 목록 새로고침    |
| `timeout`           | "요청 시간이 초과되었습니다. 다시 시도해주세요" | 재시도 버튼 제공 |
| `unknown_error`     | "작업에 실패했습니다. 다시 시도해주세요"        | 재시도 버튼 제공 |

#### Storage Errors

| Error Code          | 한국어 메시지                                            | 처리 방법                         |
| ------------------- | -------------------------------------------------------- | --------------------------------- |
| `file_too_large`    | "이미지 크기는 5MB 이하여야 합니다"                      | 이미지 압축 또는 다른 이미지 선택 |
| `invalid_file_type` | "지원하지 않는 파일 형식입니다 (JPEG, PNG, WebP만 가능)" | 다른 이미지 선택                  |
| `upload_failed`     | "이미지 업로드에 실패했습니다. 다시 시도해주세요"        | 재시도 버튼 제공                  |

### Error Handling Strategy

```typescript
// 공통 에러 핸들러
const handleError = (error: any): string => {
  // Supabase 에러 코드 매핑
  if (error?.code) {
    return ERROR_MESSAGES[error.code] || ERROR_MESSAGES.unknown_error;
  }

  // 네트워크 에러
  if (error?.message?.includes("network")) {
    return ERROR_MESSAGES.network_error;
  }

  // 기본 에러 메시지
  return ERROR_MESSAGES.unknown_error;
};
```

## Testing Strategy

### Unit Tests

#### AuthContext Tests

- `signUp()` 메서드가 올바른 파라미터로 Supabase API를 호출하는지 검증
- `signIn()` 메서드가 성공 시 세션을 AsyncStorage에 저장하는지 검증
- `signOut()` 메서드가 세션을 삭제하고 상태를 초기화하는지 검증
- 입력 검증 로직이 올바르게 동작하는지 검증

#### SubscriptionService Tests

- `createSubscription()` 메서드가 올바른 데이터로 레코드를 생성하는지 검증
- `getSubscriptions()` 메서드가 현재 사용자의 데이터만 반환하는지 검증
- `deleteSubscription()` 메서드가 연결된 이미지도 함께 삭제하는지 검증

#### StorageService Tests

- `uploadImage()` 메서드가 파일 크기를 올바르게 검증하는지 확인
- 파일 경로가 올바른 형식으로 생성되는지 검증
- Public URL이 올바르게 반환되는지 검증

### Integration Tests

#### Authentication Flow Tests

- 회원가입 → 로그인 → 로그아웃 전체 플로우 테스트
- Google SSO 로그인 플로우 테스트 (Mock OAuth)
- 세션 만료 시 자동 갱신 테스트

#### Subscription CRUD Tests

- 구독 생성 → 조회 → 수정 → 삭제 전체 플로우 테스트
- 이미지 업로드를 포함한 구독 생성 테스트
- RLS 정책이 올바르게 적용되는지 테스트 (다른 사용자 데이터 접근 차단)

### E2E Tests (선택사항)

- 신규 사용자 회원가입부터 구독 추가까지 전체 시나리오 테스트
- 기존 사용자 로그인 후 구독 관리 시나리오 테스트

## Security Considerations

### 1. API Key Management

- Supabase URL과 Anon Key는 환경 변수로 관리
- `.env.local` 파일은 `.gitignore`에 추가하여 버전 관리에서 제외
- 프로덕션 환경에서는 Expo의 `app.json` extra 필드 또는 EAS Secrets 사용

```typescript
// 환경 변수 검증
if (
  !process.env.EXPO_PUBLIC_SUPABASE_URL ||
  !process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
) {
  console.error("Supabase 환경 변수가 설정되지 않았습니다");
}
```

### 2. Row Level Security (RLS)

- 모든 테이블에 RLS 활성화
- 사용자는 자신의 `user_id`와 일치하는 데이터만 접근 가능
- RLS 정책은 데이터베이스 레벨에서 강제되므로 클라이언트 코드 우회 불가능

### 3. Password Security

- 비밀번호는 Supabase Auth에 의해 bcrypt로 해싱되어 저장
- 클라이언트에서 평문 비밀번호를 저장하거나 로깅하지 않음
- 비밀번호 최소 길이 6자 강제

### 4. Session Management

- JWT 토큰은 AsyncStorage에 암호화되어 저장
- 토큰 자동 갱신 활성화 (`autoRefreshToken: true`)
- 세션 만료 시 자동으로 로그인 화면으로 리디렉션

### 5. File Upload Security

- 파일 크기 제한: 5MB
- 허용 파일 형식: JPEG, PNG, WebP만 허용
- 파일 경로에 사용자 UUID 포함하여 다른 사용자의 파일 접근 방지
- Storage 정책을 통해 사용자는 자신의 폴더에만 업로드 가능

### 6. Input Validation

- 클라이언트 측 입력 검증 (이메일 형식, 비밀번호 길이 등)
- 서버 측 검증은 Supabase Auth 및 데이터베이스 제약조건으로 처리
- SQL Injection 방지: Supabase 클라이언트는 자동으로 파라미터화된 쿼리 사용

## Performance Optimization

### 1. Database Indexing

- `user_id` 컬럼에 인덱스 생성하여 사용자별 데이터 조회 성능 향상
- `created_at` 컬럼에 DESC 인덱스 생성하여 최신 구독 정보 조회 최적화

### 2. Image Optimization

- 업로드 전 이미지 압축 (기존 `imageCompressor.ts` 활용)
- WebP 형식 지원으로 파일 크기 감소
- 썸네일 생성 (선택사항, 향후 구현)

### 3. Caching Strategy

- 구독 목록을 React Query 또는 SWR로 캐싱 (선택사항)
- AsyncStorage에 최근 조회한 구독 목록 캐싱하여 오프라인 지원

### 4. Lazy Loading

- 구독 목록이 많을 경우 페이지네이션 적용
- 이미지는 Lazy Loading으로 필요할 때만 로드

### 5. Connection Pooling

- Supabase 클라이언트는 자동으로 연결 풀링 관리
- 불필요한 재연결 방지를 위해 싱글톤 패턴으로 클라이언트 인스턴스 관리

## Migration Strategy

### Phase 1: 기본 인프라 구축 (Week 1)

1. Supabase 프로젝트 생성 및 환경 변수 설정
2. 데이터베이스 스키마 생성 (테이블, 인덱스)
3. RLS 정책 설정
4. Storage Bucket 생성 및 정책 설정

### Phase 2: 인증 시스템 구현 (Week 2)

1. AuthContext 구현
2. LoginScreen 및 SignUpScreen UI 구현
3. 이메일 기반 인증 기능 구현
4. Google SSO 연동
5. 세션 관리 및 영속성 구현

### Phase 3: 데이터 관리 기능 구현 (Week 3)

1. SubscriptionService 구현
2. StorageService 구현
3. UserAgreementService 구현
4. 기존 화면(Home, AddSubscription)에 Supabase 연동
5. 이미지 업로드 기능 통합

### Phase 4: 테스트 및 최적화 (Week 4)

1. 단위 테스트 작성
2. 통합 테스트 작성
3. 성능 최적화 (인덱싱, 캐싱)
4. 보안 검토 및 취약점 수정
5. 사용자 피드백 반영

## Technology Stack Considerations

### Why Supabase?

1. **PostgreSQL 기반**: 강력한 관계형 데이터베이스와 ACID 트랜잭션 지원
2. **Built-in Auth**: 이메일, OAuth 등 다양한 인증 방식 기본 제공
3. **Row Level Security**: 데이터베이스 레벨의 보안 정책으로 안전한 데이터 관리
4. **Real-time Subscriptions**: 향후 실시간 동기화 기능 확장 가능
5. **Storage Integration**: 파일 저장소가 통합되어 있어 별도 서비스 불필요
6. **Open Source**: 벤더 락인 없이 자체 호스팅 가능

### Alternative Considerations

| 대안           | 장점                   | 단점                           | 선택 이유                                             |
| -------------- | ---------------------- | ------------------------------ | ----------------------------------------------------- |
| Firebase       | 쉬운 설정, 풍부한 문서 | NoSQL 제약, 복잡한 쿼리 어려움 | PostgreSQL의 관계형 데이터 모델이 구독 관리에 더 적합 |
| AWS Amplify    | AWS 생태계 통합        | 복잡한 설정, 높은 학습 곡선    | Supabase가 더 간단하고 빠른 개발 가능                 |
| Custom Backend | 완전한 제어            | 개발 시간 증가, 유지보수 부담  | MVP 단계에서는 Supabase로 빠른 출시 우선              |

### Google OAuth Configuration

Google Cloud Console에서 다음 설정이 필요합니다:

1. OAuth 2.0 클라이언트 ID 생성
2. Authorized redirect URIs 설정:
   - `https://<project-ref>.supabase.co/auth/v1/callback`
3. OAuth consent screen 설정 (앱 이름, 로고, 개인정보처리방침 URL)
4. Supabase Dashboard에서 Google Provider 활성화 및 Client ID/Secret 입력

### Environment Variables

```bash
# .env.local
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Google OAuth (Supabase Dashboard에서 설정)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

## Deployment Considerations

### Supabase Project Setup

1. Supabase 프로젝트 생성 (Free tier로 시작 가능)
2. 데이터베이스 마이그레이션 실행
3. RLS 정책 적용
4. Storage Bucket 생성
5. Google OAuth Provider 설정

### React Native App Deployment

1. 환경 변수를 EAS Secrets에 저장
2. iOS/Android 빌드 시 환경 변수 주입
3. App Store/Play Store 제출 전 보안 검토

### Monitoring and Logging

- Supabase Dashboard에서 API 사용량, 에러 로그 모니터링
- Sentry 또는 Crashlytics 연동하여 클라이언트 에러 추적 (선택사항)
- 성능 메트릭 수집 (기존 `performanceMonitor.ts` 활용)

## Future Enhancements

### Phase 5: 고급 기능 (향후 계획)

1. **실시간 동기화**: Supabase Realtime으로 여러 기기 간 구독 정보 실시간 동기화
2. **오프라인 지원**: AsyncStorage 캐싱 강화 및 오프라인 모드 구현
3. **알림 기능**: 결제일 알림을 위한 Push Notification 연동
4. **데이터 분석**: 월별/연도별 구독 비용 통계 및 차트
5. **공유 기능**: 가족 구성원과 구독 정보 공유
6. **다국어 지원**: 영어, 일본어 등 추가 언어 지원
7. **소셜 로그인 확장**: Apple, Facebook 로그인 추가
