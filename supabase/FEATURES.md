# SubHub 기능 문서 / Features Documentation

이 문서는 SubHub 앱의 주요 기능과 사용자 플로우를 설명합니다.

This document describes the main features and user flows of the SubHub app.

## 구독 추가 플로우 / Subscription Addition Flow

### 1. 구독 소스 선택 / Choose Subscription Source

**화면**: `ChooseSubscriptionSource.tsx`

사용자는 구독 정보를 추가할 방법을 선택할 수 있습니다.

Users can choose how to add subscription information.

#### 사용 가능한 옵션 / Available Options

##### 📷 사진 촬영으로 추가하기 (추천) / Add by Photo Capture (Recommended)

- **설명**: 청구서나 영수증을 촬영하면 자동으로 구독 정보를 인식합니다
- **기술**: ML Kit Text Recognition을 사용한 OCR
- **플로우**:

  1. 카메라 권한 요청
  2. 카메라로 문서 촬영
  3. OCR로 텍스트 추출
  4. 서비스명, 가격, 통화 자동 인식
  5. AddSubscription 화면으로 이동 (인식된 정보 자동 입력)

- **Description**: Automatically recognizes subscription information by capturing invoices or receipts
- **Technology**: OCR using ML Kit Text Recognition
- **Flow**:
  1. Request camera permission
  2. Capture document with camera
  3. Extract text with OCR
  4. Auto-recognize service name, price, currency
  5. Navigate to AddSubscription screen (auto-filled with recognized info)

**관련 파일 / Related Files**:

- `screens/CameraCapture.tsx`
- `services/ocrService.ts`
- `services/subscriptionParser.ts`

##### 📄 문서로 추가하기 / Add by Document Upload

- **설명**: PDF 파일을 업로드해서 구독 정보를 추가합니다
- **상태**: 🚧 개발 예정 (현재 비활성화)
- **플로우**:

  1. 파일 선택 권한 요청
  2. PDF 파일 선택
  3. PDF에서 텍스트 추출
  4. 구독 정보 파싱
  5. AddSubscription 화면으로 이동

- **Description**: Add subscription information by uploading PDF files
- **Status**: 🚧 Coming Soon (currently disabled)
- **Flow**:
  1. Request file access permission
  2. Select PDF file
  3. Extract text from PDF
  4. Parse subscription information
  5. Navigate to AddSubscription screen

##### ✏️ 직접 추가하기 / Add Manually

- **설명**: 자동 등록되지 않은 구독을 직접 입력해 등록합니다
- **상태**: ⚠️ 주석 처리됨 (2025-01-18)
- **사유**: 현재 AddSubscription 화면이 수동 입력을 지원하므로 중복 기능

- **Description**: Manually enter subscription information
- **Status**: ⚠️ Commented out (2025-01-18)
- **Reason**: Redundant feature as AddSubscription screen already supports manual input

**코드 변경 이력 / Code Change History**:

```typescript
// 2025-01-18: 직접 추가하기 옵션 주석 처리
// Commented out manual addition option as it's redundant
{
  /* <OptionCard
  title="직접 추가하기"
  description={`자동 등록되지 않은 구독을 직접 입력해 등록합니다.`}
  iconName="add-circle-outline"
  iconColor={theme.primaryFg}
  onPress={handleDirectAdd}
/> */
}
```

### 2. 구독 정보 입력 / Enter Subscription Details

**화면**: `AddSubscription.tsx`

사용자는 구독 정보를 입력하거나 OCR로 인식된 정보를 수정할 수 있습니다.

Users can enter subscription information or modify OCR-recognized data.

#### 입력 필드 / Input Fields

##### 기본 정보 / Basic Information

- **구독 이미지** (선택): 갤러리에서 이미지 선택 또는 제거
- **서비스 이름** (필수): 구독 서비스명 (예: Netflix, 유튜브 프리미엄)
- **카테고리** (선택): 스트리밍, 음악, 클라우드, 생산성, 쇼핑, 기타

- **Subscription Image** (optional): Select from gallery or remove
- **Service Name** (required): Subscription service name (e.g., Netflix, YouTube Premium)
- **Category** (optional): Streaming, Music, Cloud, Productivity, Shopping, Other

##### 요금 정보 / Pricing Information

- **요금** (필수): 구독 요금 (숫자만 입력)
- **통화** (필수): KRW, USD, EUR, JPY

- **Price** (required): Subscription price (numbers only)
- **Currency** (required): KRW, USD, EUR, JPY

##### 결제 정보 / Payment Information

- **결제 주기** (필수): 매월, 매년, 매주
- **매월 결제일** (필수): 1-31일
- **결제 수단** (선택): 신용카드, 체크카드, 계좌이체, 휴대폰 결제, 기타

- **Billing Cycle** (required): Monthly, Yearly, Weekly
- **Payment Date** (required): 1-31
- **Payment Method** (optional): Credit Card, Debit Card, Bank Transfer, Mobile Payment, Other

#### 데이터 저장 플로우 / Data Saving Flow

1. **유효성 검증** / Validation

   - 서비스 이름 필수 확인
   - 요금 숫자 형식 확인
   - 결제일 범위 확인 (1-31)

2. **이미지 업로드** (선택 시) / Image Upload (if selected)

   - Supabase Storage에 이미지 업로드
   - 파일 경로: `{user_uuid}/{YYYY-MM-DD}_{random_id}/{filename}`
   - 파일 크기 제한: 5MB
   - 허용 형식: JPEG, PNG, WebP
   - Public URL 반환

3. **구독 데이터 저장** / Save Subscription Data

   - Supabase `subscriptions` 테이블에 INSERT
   - RLS 정책으로 사용자별 데이터 격리
   - 이미지 URL 포함 (업로드한 경우)

4. **성공 처리** / Success Handling
   - 성공 알림 표시
   - Home 화면으로 이동
   - 구독 목록 자동 새로고침

**관련 파일 / Related Files**:

- `screens/AddSubscription.tsx`
- `services/subscriptionService.ts`
- `services/storageService.ts`
- `types/Subscription.ts`

## 구독 관리 / Subscription Management

### 구독 목록 조회 / View Subscription List

**화면**: `Home.tsx`

사용자의 모든 구독을 조회하고 관리합니다.

View and manage all user subscriptions.

#### 기능 / Features

- 구독 목록 표시 (서비스명, 가격, 결제일)
- 빈 상태 처리 (구독이 없을 때 EmptyState 표시)
- 로딩 상태 표시
- 오류 상태 처리

- Display subscription list (service name, price, payment date)
- Empty state handling (show EmptyState when no subscriptions)
- Loading state display
- Error state handling

### 구독 삭제 / Delete Subscription

#### 기능 / Features

- 구독 삭제 버튼 또는 스와이프 액션
- 삭제 확인 다이얼로그
- 연결된 이미지도 Storage에서 삭제
- 목록 자동 새로고침

- Delete button or swipe action
- Delete confirmation dialog
- Delete associated image from Storage
- Auto-refresh list

**관련 파일 / Related Files**:

- `screens/Home.tsx`
- `services/subscriptionService.ts`
- `services/storageService.ts`

## 인증 / Authentication

### 회원가입 / Sign Up

**화면**: `SignUpScreen.tsx`

#### 기능 / Features

- 이메일/비밀번호 회원가입
- 약관 동의 체크박스
- 입력 검증 (이메일 형식, 비밀번호 최소 6자)
- 에러 메시지 한국어 표시

- Email/password sign up
- Terms agreement checkbox
- Input validation (email format, password min 6 chars)
- Error messages in Korean

### 로그인 / Sign In

**화면**: `LoginScreen.tsx`

#### 기능 / Features

- 이메일/비밀번호 로그인
- Google SSO 로그인
- 세션 영속성 (AsyncStorage)
- 자동 로그인 (세션 복원)

- Email/password sign in
- Google SSO sign in
- Session persistence (AsyncStorage)
- Auto sign in (session restoration)

### 로그아웃 / Sign Out

**화면**: `Settings.tsx`

#### 기능 / Features

- 로그아웃 버튼
- 로그아웃 확인 다이얼로그
- 세션 삭제
- LoginScreen으로 이동

- Sign out button
- Sign out confirmation dialog
- Session deletion
- Navigate to LoginScreen

**관련 파일 / Related Files**:

- `context/AuthProvider.tsx`
- `screens/LoginScreen.tsx`
- `screens/SignUpScreen.tsx`
- `screens/Settings.tsx`

## 기술 스택 / Technology Stack

### OCR / Text Recognition

- **라이브러리**: `@react-native-ml-kit/text-recognition`
- **지원 언어**: 한국어, 영어, 일본어, 중국어 등
- **정확도**: 청구서/영수증 텍스트 인식에 최적화

- **Library**: `@react-native-ml-kit/text-recognition`
- **Supported Languages**: Korean, English, Japanese, Chinese, etc.
- **Accuracy**: Optimized for invoice/receipt text recognition

### 백엔드 / Backend

- **Supabase**: PostgreSQL 데이터베이스, Storage, Authentication
- **RLS**: Row Level Security로 사용자별 데이터 격리
- **Storage**: 이미지 파일 저장 (5MB 제한)

- **Supabase**: PostgreSQL database, Storage, Authentication
- **RLS**: Row Level Security for user data isolation
- **Storage**: Image file storage (5MB limit)

### 상태 관리 / State Management

- **React Context**: AuthProvider, ThemeProvider
- **AsyncStorage**: 세션 영속성, 테마 설정 저장

- **React Context**: AuthProvider, ThemeProvider
- **AsyncStorage**: Session persistence, theme settings storage

## 향후 계획 / Future Plans

### 🚧 개발 예정 / Coming Soon

1. **문서 업로드 기능** / Document Upload Feature

   - PDF 파일 업로드 지원
   - PDF에서 텍스트 추출
   - 구독 정보 자동 파싱

2. **구독 알림** / Subscription Notifications

   - 결제일 알림
   - 가격 변동 알림
   - 무료 체험 종료 알림

3. **통계 및 분석** / Statistics & Analytics

   - 월별 구독 비용 통계
   - 카테고리별 지출 분석
   - 구독 트렌드 차트

4. **구독 공유** / Subscription Sharing
   - 가족/친구와 구독 공유
   - 공유 비용 분담 계산

## 문제 해결 / Troubleshooting

### OCR 인식 실패 / OCR Recognition Failure

- 조명이 충분한 환경에서 촬영
- 문서를 평평하게 펴서 촬영
- 텍스트가 선명하게 보이도록 초점 맞추기

- Capture in well-lit environment
- Flatten document before capturing
- Focus clearly on text

### 이미지 업로드 실패 / Image Upload Failure

- 파일 크기 5MB 이하 확인
- 지원 형식 확인 (JPEG, PNG, WebP)
- 네트워크 연결 확인

- Check file size is under 5MB
- Check supported formats (JPEG, PNG, WebP)
- Check network connection

### 로그인 실패 / Sign In Failure

- 이메일/비밀번호 확인
- 네트워크 연결 확인
- Supabase 서비스 상태 확인

- Check email/password
- Check network connection
- Check Supabase service status

## 참고 문서 / References

- [Supabase 설정 가이드](./README.md)
- [Storage 설정 가이드](./STORAGE_SETUP.md)
- [Google OAuth 설정 가이드](./GOOGLE_OAUTH_SETUP.md)
- [Design Document](../.kiro/specs/supabase-auth-database/design.md)
- [Requirements Document](../.kiro/specs/supabase-auth-database/requirements.md)
- [Tasks Document](../.kiro/specs/supabase-auth-database/tasks.md)
