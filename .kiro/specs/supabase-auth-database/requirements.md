# Requirements Document

## Introduction

SubHub 앱에 Supabase 백엔드를 연동하여 사용자 인증(이메일 기반 및 Google SSO)과 구독 정보 저장을 위한 데이터베이스 및 스토리지 시스템을 구축합니다. 이를 통해 사용자는 안전하게 로그인하고, 자신의 구독 정보를 클라우드에 저장하여 여러 기기에서 동기화할 수 있습니다.

## Glossary

- **Supabase**: PostgreSQL 기반의 오픈소스 백엔드 서비스 플랫폼
- **Auth System**: Supabase의 사용자 인증 시스템
- **SSO (Single Sign-On)**: 단일 인증으로 여러 서비스에 접근할 수 있는 인증 방식
- **Storage Bucket**: Supabase의 파일 저장소 단위
- **Session**: 사용자의 로그인 상태를 유지하는 인증 토큰
- **RLS (Row Level Security)**: PostgreSQL의 행 단위 보안 정책
- **Public URL**: 외부에서 접근 가능한 파일의 URL 주소
- **AsyncStorage**: React Native의 로컬 키-값 저장소

## Requirements

### Requirement 1: Supabase 프로젝트 연동

**User Story:** As a developer, I want to connect the React Native app to Supabase, so that the app can use backend services for authentication and data storage.

#### Acceptance Criteria

1. WHEN 앱이 시작되면 THEN Auth System SHALL Supabase 프로젝트에 연결을 초기화
2. WHEN Supabase 연결이 초기화되면 THEN Auth System SHALL AsyncStorage를 사용하여 세션 정보를 로컬에 저장
3. WHEN 환경 변수(EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY)가 설정되지 않았으면 THEN Auth System SHALL 콘솔에 경고 메시지를 출력
4. WHEN Supabase 클라이언트가 생성되면 THEN Auth System SHALL autoRefreshToken을 true로 설정하여 토큰 자동 갱신을 활성화

### Requirement 2: 이메일 기반 회원가입

**User Story:** As a new user, I want to sign up with my email and password, so that I can create an account and access the app.

#### Acceptance Criteria

1. WHEN 사용자가 회원가입 화면에 접근하면 THEN Auth System SHALL 이메일 입력 필드, 비밀번호 입력 필드, 비밀번호 확인 필드, [회원가입] 버튼을 표시
2. WHEN 사용자가 유효하지 않은 이메일 형식을 입력하면 THEN Auth System SHALL "유효한 이메일 주소를 입력해주세요" 오류 메시지를 표시
3. WHEN 사용자가 6자 미만의 비밀번호를 입력하면 THEN Auth System SHALL "비밀번호는 최소 6자 이상이어야 합니다" 오류 메시지를 표시
4. WHEN 사용자가 비밀번호와 비밀번호 확인이 일치하지 않으면 THEN Auth System SHALL "비밀번호가 일치하지 않습니다" 오류 메시지를 표시
5. WHEN 사용자가 유효한 이메일과 비밀번호로 [회원가입] 버튼을 누르면 THEN Auth System SHALL 3초 이내에 Supabase에 새 사용자를 생성
6. WHEN 회원가입이 성공하면 THEN Auth System SHALL 사용자에게 "회원가입이 완료되었습니다. 이메일을 확인해주세요" 메시지를 표시
7. WHEN 이미 존재하는 이메일로 회원가입을 시도하면 THEN Auth System SHALL "이미 가입된 이메일입니다" 오류 메시지를 표시

### Requirement 3: 이메일 기반 로그인

**User Story:** As a registered user, I want to log in with my email and password, so that I can access my subscription data.

#### Acceptance Criteria

1. WHEN 사용자가 로그인 화면에 접근하면 THEN Auth System SHALL 이메일 입력 필드, 비밀번호 입력 필드, [로그인] 버튼, [회원가입] 버튼을 표시
2. WHEN 사용자가 유효한 이메일과 비밀번호로 [로그인] 버튼을 누르면 THEN Auth System SHALL 3초 이내에 Supabase 인증을 완료하고 Session을 생성
3. WHEN 로그인이 성공하면 THEN Auth System SHALL 사용자를 메인 화면(Home)으로 이동
4. WHEN 사용자가 잘못된 이메일 또는 비밀번호를 입력하면 THEN Auth System SHALL "이메일 또는 비밀번호가 올바르지 않습니다" 오류 메시지를 표시
5. WHEN 로그인 요청이 네트워크 오류로 실패하면 THEN Auth System SHALL "네트워크 연결을 확인해주세요" 오류 메시지를 표시

### Requirement 4: Google SSO 로그인

**User Story:** As a user, I want to sign in with my Google account, so that I can quickly access the app without creating a new password.

#### Acceptance Criteria

1. WHEN 사용자가 로그인 화면에 접근하면 THEN Auth System SHALL Google 브랜딩 가이드라인을 준수한 [Sign in with Google] 버튼을 표시
2. WHEN 사용자가 [Sign in with Google] 버튼을 누르면 THEN Auth System SHALL 2초 이내에 Google 인증 화면으로 리디렉션
3. WHEN 사용자가 Google 계정 선택 및 인증을 완료하면 THEN Auth System SHALL Supabase를 통해 Google 계정 정보로 로그인 또는 회원가입을 처리
4. WHEN Google SSO 로그인이 성공하면 THEN Auth System SHALL Session을 생성하고 사용자를 메인 화면으로 이동
5. WHEN 사용자가 Google 인증을 취소하면 THEN Auth System SHALL 로그인 화면으로 돌아가고 오류 메시지를 표시하지 않음
6. WHEN Google SSO 인증이 실패하면 THEN Auth System SHALL "Google 로그인에 실패했습니다. 다시 시도해주세요" 오류 메시지를 표시

### Requirement 5: 인증 상태 관리

**User Story:** As a user, I want the app to remember my login status, so that I don't have to log in every time I open the app.

#### Acceptance Criteria

1. WHEN 앱이 시작되면 THEN Auth System SHALL AsyncStorage에서 저장된 Session을 확인
2. WHEN 유효한 Session이 존재하면 THEN Auth System SHALL 사용자를 메인 화면으로 이동
3. WHEN 유효한 Session이 존재하지 않으면 THEN Auth System SHALL 사용자를 로그인 화면으로 이동
4. WHEN 사용자가 로그아웃 버튼을 누르면 THEN Auth System SHALL 1초 이내에 Session을 삭제하고 로그인 화면으로 이동
5. WHEN Session이 만료되면 THEN Auth System SHALL 자동으로 토큰을 갱신하거나 로그인 화면으로 이동

### Requirement 6: 데이터베이스 스키마 구축

**User Story:** As a developer, I want to create database tables for user agreements and subscriptions, so that user data can be stored securely in Supabase.

#### Acceptance Criteria

1. WHEN 데이터베이스 마이그레이션을 실행하면 THEN Supabase SHALL user_agreements 테이블을 생성하고 id(PK, uuid), user_id(FK, uuid), agreed_at(timestamp), agreement_version(TEXT) 컬럼을 포함
2. WHEN 데이터베이스 마이그레이션을 실행하면 THEN Supabase SHALL subscriptions 테이블을 생성하고 id(PK, uuid), user_id(FK, uuid), service_name(TEXT, not null), category(TEXT), price(NUMERIC, not null), currency(TEXT, not null), billing_cycle(TEXT, not null), payment_date(INTEGER), payment_method(TEXT), image_url(TEXT), created_at(timestamp) 컬럼을 포함
3. WHEN user_agreements 테이블이 생성되면 THEN Supabase SHALL user_id 컬럼에 auth.users 테이블에 대한 외래 키 제약조건을 설정
4. WHEN subscriptions 테이블이 생성되면 THEN Supabase SHALL user_id 컬럼에 auth.users 테이블에 대한 외래 키 제약조건을 설정
5. WHEN 테이블이 생성되면 THEN Supabase SHALL RLS 정책을 활성화하여 사용자가 자신의 데이터만 접근할 수 있도록 설정

### Requirement 7: RLS 보안 정책 설정

**User Story:** As a user, I want my subscription data to be private, so that other users cannot access my information.

#### Acceptance Criteria

1. WHEN RLS 정책이 설정되면 THEN Supabase SHALL 사용자가 자신의 user_id와 일치하는 user_agreements 레코드만 조회할 수 있도록 허용
2. WHEN RLS 정책이 설정되면 THEN Supabase SHALL 사용자가 자신의 user_id와 일치하는 subscriptions 레코드만 조회, 생성, 수정, 삭제할 수 있도록 허용
3. WHEN 사용자가 다른 사용자의 데이터에 접근을 시도하면 THEN Supabase SHALL 접근을 거부하고 빈 결과를 반환
4. WHEN 인증되지 않은 사용자가 데이터에 접근을 시도하면 THEN Supabase SHALL 접근을 거부하고 401 Unauthorized 오류를 반환

### Requirement 8: 스토리지 버킷 생성 및 설정

**User Story:** As a user, I want to upload images of my subscription receipts, so that I can keep visual records of my subscriptions.

#### Acceptance Criteria

1. WHEN 스토리지 설정을 실행하면 THEN Supabase SHALL subscription_images 이름의 public bucket을 생성
2. WHEN subscription_images bucket이 생성되면 THEN Supabase SHALL 파일 크기 제한을 5MB로 설정
3. WHEN subscription_images bucket이 생성되면 THEN Supabase SHALL 허용 파일 형식을 image/jpeg, image/png, image/webp로 제한
4. WHEN bucket 정책이 설정되면 THEN Supabase SHALL 인증된 사용자만 파일을 업로드할 수 있도록 허용
5. WHEN bucket 정책이 설정되면 THEN Supabase SHALL 모든 사용자가 Public URL을 통해 이미지를 조회할 수 있도록 허용

### Requirement 9: 이미지 업로드 기능

**User Story:** As a user, I want to upload an image when adding a subscription, so that I can visually identify my subscriptions.

#### Acceptance Criteria

1. WHEN 사용자가 구독 추가 화면에서 이미지를 선택하면 THEN Storage Bucket SHALL 이미지 파일 크기가 5MB 이하인지 검증
2. WHEN 이미지 크기가 5MB를 초과하면 THEN Storage Bucket SHALL "이미지 크기는 5MB 이하여야 합니다" 오류 메시지를 표시
3. WHEN 사용자가 유효한 이미지를 업로드하면 THEN Storage Bucket SHALL user*uuid/{YYYY-MM-DD}*{random_id}/{original_filename} 경로에 파일을 저장
4. WHEN 이미지 업로드가 성공하면 THEN Storage Bucket SHALL 5초 이내에 Public URL을 반환
5. WHEN 이미지 업로드가 실패하면 THEN Storage Bucket SHALL "이미지 업로드에 실패했습니다. 다시 시도해주세요" 오류 메시지를 표시
6. WHEN Public URL을 받으면 THEN Auth System SHALL subscriptions 테이블의 image_url 필드에 URL을 저장

### Requirement 10: 구독 정보 CRUD 작업

**User Story:** As a user, I want to create, read, update, and delete my subscription information, so that I can manage my subscriptions effectively.

#### Acceptance Criteria

1. WHEN 사용자가 새 구독을 추가하면 THEN Supabase SHALL 2초 이내에 subscriptions 테이블에 레코드를 생성하고 현재 사용자의 user_id를 자동으로 설정
2. WHEN 사용자가 메인 화면에 접근하면 THEN Supabase SHALL 3초 이내에 현재 사용자의 모든 구독 정보를 조회하여 반환
3. WHEN 사용자가 구독 정보를 수정하면 THEN Supabase SHALL 2초 이내에 해당 레코드를 업데이트
4. WHEN 사용자가 구독을 삭제하면 THEN Supabase SHALL 2초 이내에 해당 레코드를 삭제하고 연결된 이미지 파일도 Storage Bucket에서 삭제
5. WHEN 데이터베이스 작업이 실패하면 THEN Supabase SHALL 사용자에게 "작업에 실패했습니다. 다시 시도해주세요" 오류 메시지를 표시

### Requirement 11: 약관 동의 기록

**User Story:** As a user, I want my agreement to terms and conditions to be recorded, so that the app complies with legal requirements.

#### Acceptance Criteria

1. WHEN 사용자가 회원가입을 완료하면 THEN Auth System SHALL user_agreements 테이블에 동의 기록을 생성
2. WHEN 약관 동의 기록이 생성되면 THEN Auth System SHALL agreed_at 필드에 현재 시간을 자동으로 설정
3. WHEN 약관 동의 기록이 생성되면 THEN Auth System SHALL agreement_version 필드에 현재 약관 버전(예: "v1.0")을 저장
4. WHEN 사용자가 앱에 로그인하면 THEN Auth System SHALL user_agreements 테이블에서 동의 기록을 조회하여 최신 약관에 동의했는지 확인

## Non-Functional Requirements

### Performance

- 모든 인증 작업(로그인, 회원가입)은 3초 이내에 완료되어야 합니다
- 데이터베이스 조회 작업은 3초 이내에 완료되어야 합니다
- 이미지 업로드는 5초 이내에 완료되어야 합니다 (5MB 기준)

### Security

- 모든 비밀번호는 Supabase Auth에 의해 암호화되어 저장되어야 합니다
- RLS 정책을 통해 사용자는 자신의 데이터만 접근할 수 있어야 합니다
- API 키는 환경 변수로 관리되어야 하며 코드에 하드코딩되지 않아야 합니다

### Usability

- 모든 오류 메시지는 한국어로 표시되어야 합니다
- 로딩 상태는 사용자에게 명확하게 표시되어야 합니다 (스피너 또는 로딩 인디케이터)

### Compatibility

- iOS 16.0 이상에서 동작해야 합니다
- Android API 레벨 21 이상에서 동작해야 합니다
- Expo SDK 54와 호환되어야 합니다
