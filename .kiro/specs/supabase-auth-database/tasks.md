# Implementation Plan

- [x] 1. Supabase 프로젝트 초기 설정

  - Supabase 프로젝트 생성 및 환경 변수 설정
  - `.env.local` 파일에 EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY 추가
  - 기존 `utils/supabase.ts` 파일 검증 및 설정 확인
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. 데이터베이스 스키마 및 보안 정책 구축

  - Supabase SQL Editor에서 데이터베이스 마이그레이션 실행
  - user_agreements 테이블 생성 (id, user_id, agreed_at, agreement_version)
  - subscriptions 테이블 생성 (id, user_id, service_name, category, price, currency, billing_cycle, payment_date, payment_method, image_url, created_at, updated_at)
  - 외래 키 제약조건 설정 (auth.users 참조)
  - 인덱스 생성 (user_id, created_at)
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 3. Row Level Security (RLS) 정책 설정

  - user_agreements 테이블에 RLS 활성화 및 정책 생성
  - subscriptions 테이블에 RLS 활성화 및 정책 생성 (SELECT, INSERT, UPDATE, DELETE)
  - RLS 정책 테스트 (다른 사용자 데이터 접근 차단 확인)
  - _Requirements: 6.5, 7.1, 7.2, 7.3, 7.4_

- [x] 4. Storage Bucket 생성 및 정책 설정

  - subscription_images 이름의 public bucket 생성
  - 파일 크기 제한 5MB, 허용 파일 형식 설정 (image/jpeg, image/png, image/webp)
  - Storage 정책 생성 (인증된 사용자 업로드, 공개 읽기)
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 5. AuthContext 구현
- [x] 5.1 AuthContext 및 AuthProvider 생성

  - `context/AuthProvider.tsx` 파일 생성
  - AuthContextType 인터페이스 정의 (user, session, loading, signUp, signIn, signInWithGoogle, signOut)
  - Supabase Auth 상태 변경 리스너 설정 (onAuthStateChange)
  - AsyncStorage를 통한 세션 영속성 구현
  - _Requirements: 1.2, 5.1, 5.2, 5.4_

- [x] 5.2 이메일 회원가입 메서드 구현

  - signUp(email, password) 메서드 구현
  - 입력 검증 로직 (이메일 형식, 비밀번호 최소 6자)
  - Supabase auth.signUp() 호출
  - 에러 핸들링 및 한국어 메시지 매핑
  - _Requirements: 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

- [x] 5.3 이메일 로그인 메서드 구현

  - signIn(email, password) 메서드 구현
  - Supabase auth.signInWithPassword() 호출
  - 세션 AsyncStorage 저장
  - 에러 핸들링 및 한국어 메시지 매핑
  - _Requirements: 3.2, 3.4, 3.5_

- [x] 5.4 Google SSO 메서드 구현

  - signInWithGoogle() 메서드 구현
  - Supabase auth.signInWithOAuth({provider: 'google'}) 호출
  - OAuth 리디렉션 처리
  - 에러 핸들링 및 한국어 메시지 매핑
  - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 5.5 로그아웃 메서드 구현

  - signOut() 메서드 구현
  - Supabase auth.signOut() 호출
  - AsyncStorage 세션 삭제
  - 상태 초기화
  - _Requirements: 5.4_

- [x] 5.6 App.tsx에 AuthProvider 통합

  - App.tsx에서 AuthProvider로 앱 래핑
  - ThemeProvider와 함께 컨텍스트 계층 구성
  - _Requirements: 5.1_

- [x] 6. 인증 화면 UI 구현
- [x] 6.1 LoginScreen 컴포넌트 생성

  - `screens/LoginScreen.tsx` 파일 생성
  - 이메일, 비밀번호 입력 필드 UI 구현
  - [로그인] 버튼, [Sign in with Google] 버튼 구현
  - [회원가입] 링크 구현
  - 로딩 인디케이터 및 오류 메시지 표시 영역 추가
  - styled-components로 스타일링 (기존 디자인 시스템 준수)
  - _Requirements: 3.1, 4.1_

- [x] 6.2 SignUpScreen 컴포넌트 생성

  - `screens/SignUpScreen.tsx` 파일 생성
  - 이메일, 비밀번호, 비밀번호 확인 입력 필드 UI 구현
  - 약관 동의 체크박스 추가
  - [회원가입] 버튼, [로그인] 링크 구현
  - 로딩 인디케이터 및 오류 메시지 표시 영역 추가
  - styled-components로 스타일링
  - _Requirements: 2.1_

- [x] 6.3 LoginScreen 로직 연결

  - AuthContext의 signIn, signInWithGoogle 메서드 연결
  - 입력 검증 및 오류 메시지 표시
  - 로그인 성공 시 Home 화면으로 네비게이션
  - _Requirements: 3.2, 3.3, 4.3, 4.4_

- [x] 6.4 SignUpScreen 로직 연결

  - AuthContext의 signUp 메서드 연결
  - 입력 검증 (이메일 형식, 비밀번호 일치, 약관 동의)
  - 회원가입 성공 시 안내 메시지 표시 및 LoginScreen으로 이동
  - _Requirements: 2.2, 2.3, 2.4, 2.5, 2.6_

- [ ] 7. 네비게이션 구조 업데이트
- [ ] 7.1 AuthStack 생성

  - `navigations/AuthStack.tsx` 파일 생성
  - LoginScreen, SignUpScreen을 포함하는 Stack Navigator 구현
  - 헤더 스타일링 (기존 MainStack과 일관성 유지)
  - _Requirements: 5.3_

- [ ] 7.2 AppNaviContainer 업데이트

  - AuthContext의 user 상태에 따라 AuthStack 또는 MainStack 표시
  - 로딩 상태 처리 (스플래시 화면 또는 로딩 인디케이터)
  - _Requirements: 5.2, 5.3_

- [ ] 8. Google OAuth 설정
- [ ] 8.1 Google Cloud Console 설정

  - OAuth 2.0 클라이언트 ID 생성
  - Authorized redirect URIs 설정
  - OAuth consent screen 설정
  - _Requirements: 4.2_

- [ ] 8.2 Supabase Dashboard에서 Google Provider 활성화

  - Google Client ID 및 Secret 입력
  - Redirect URL 확인
  - _Requirements: 4.3_

- [ ] 9. 서비스 레이어 구현
- [ ] 9.1 SubscriptionService 생성

  - `services/subscriptionService.ts` 파일 생성
  - createSubscription() 메서드 구현 (Supabase INSERT)
  - getSubscriptions() 메서드 구현 (Supabase SELECT with user_id filter)
  - updateSubscription() 메서드 구현 (Supabase UPDATE)
  - deleteSubscription() 메서드 구현 (Supabase DELETE)
  - 에러 핸들링 및 한국어 메시지 매핑
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [ ] 9.2 StorageService 생성

  - `services/storageService.ts` 파일 생성
  - uploadImage() 메서드 구현 (파일 크기 검증, Supabase Storage upload)
  - deleteImage() 메서드 구현 (Supabase Storage remove)
  - getPublicUrl() 메서드 구현
  - 파일 경로 생성 로직 (user*uuid/{YYYY-MM-DD}*{random_id}/{filename})
  - 에러 핸들링 및 한국어 메시지 매핑
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [ ] 9.3 UserAgreementService 생성

  - `services/userAgreementService.ts` 파일 생성
  - recordAgreement() 메서드 구현 (Supabase INSERT)
  - checkAgreement() 메서드 구현 (Supabase SELECT)
  - _Requirements: 11.1, 11.2, 11.3, 11.4_

- [ ] 10. 기존 화면에 Supabase 연동
- [ ] 10.1 Home 화면 업데이트

  - SubscriptionService.getSubscriptions() 호출하여 구독 목록 조회
  - 로딩 상태 및 오류 상태 처리
  - EmptyState 컴포넌트 조건부 렌더링 (구독이 없을 때만 표시)
  - 구독 목록 UI 구현 (FlatList 또는 ScrollView)
  - _Requirements: 10.2_

- [ ] 10.2 AddSubscription 화면 업데이트

  - 이미지 선택 시 StorageService.uploadImage() 호출
  - 이미지 업로드 성공 후 publicUrl 받기
  - SubscriptionService.createSubscription() 호출 (imageUrl 포함)
  - 로딩 상태 및 오류 상태 처리
  - 성공 시 Home 화면으로 네비게이션
  - _Requirements: 9.3, 9.4, 9.5, 9.6, 10.1_

- [ ] 10.3 구독 삭제 기능 추가

  - Home 화면에 구독 삭제 버튼 또는 스와이프 액션 추가
  - 삭제 확인 다이얼로그 표시
  - SubscriptionService.deleteSubscription() 호출
  - 연결된 이미지도 StorageService.deleteImage()로 삭제
  - 목록 새로고침
  - _Requirements: 10.4_

- [ ] 11. Subscription 타입 업데이트

  - `types/Subscription.ts` 파일 업데이트
  - Subscription 인터페이스에 category, currency, billingCycle, paymentDate, paymentMethod, imageUrl 필드 추가
  - CreateSubscriptionInput 인터페이스 업데이트
  - _Requirements: 6.2_

- [ ] 12. 약관 동의 기능 통합
- [ ] 12.1 SignUpScreen에서 약관 동의 기록

  - 회원가입 성공 후 UserAgreementService.recordAgreement() 호출
  - 현재 약관 버전 "v1.0" 전달
  - _Requirements: 11.1, 11.2, 11.3_

- [ ] 12.2 로그인 시 약관 동의 확인

  - AuthContext에서 로그인 성공 후 UserAgreementService.checkAgreement() 호출
  - 최신 약관에 동의하지 않은 경우 약관 동의 화면으로 이동 (선택사항)
  - _Requirements: 11.4_

- [ ] 13. 에러 핸들링 및 사용자 피드백
- [ ] 13.1 공통 에러 핸들러 구현

  - `utils/errorHandler.ts` 파일 생성
  - Supabase 에러 코드를 한국어 메시지로 매핑하는 함수 구현
  - 네트워크 에러, 타임아웃 에러 처리
  - _Requirements: 3.4, 3.5, 4.6, 10.5_

- [ ] 13.2 Toast 또는 Alert 컴포넌트 추가

  - 성공/오류 메시지를 표시하는 공통 컴포넌트 생성
  - 모든 화면에서 일관된 피드백 제공
  - _Requirements: 2.6, 3.3, 10.5_

- [ ] 14. 성능 최적화
- [ ] 14.1 이미지 압축 통합

  - 기존 `utils/imageCompressor.ts` 활용
  - StorageService.uploadImage()에서 업로드 전 이미지 압축
  - _Requirements: 9.1_

- [ ] 14.2 구독 목록 캐싱

  - AsyncStorage에 최근 조회한 구독 목록 캐싱
  - 오프라인 시 캐시된 데이터 표시
  - 온라인 복귀 시 자동 동기화
  - _Requirements: 10.2_

- [ ]\* 15. 테스트 작성
- [ ]\* 15.1 AuthContext 단위 테스트

  - signUp, signIn, signOut 메서드 테스트
  - 입력 검증 로직 테스트
  - 세션 저장 및 복원 테스트
  - _Requirements: 2.2, 2.3, 2.4, 3.2, 5.4_

- [ ]\* 15.2 SubscriptionService 단위 테스트

  - createSubscription, getSubscriptions, updateSubscription, deleteSubscription 메서드 테스트
  - RLS 정책 테스트 (다른 사용자 데이터 접근 차단)
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 7.2_

- [ ]\* 15.3 StorageService 단위 테스트

  - uploadImage 메서드 테스트 (파일 크기 검증)
  - deleteImage 메서드 테스트
  - 파일 경로 생성 로직 테스트
  - _Requirements: 9.1, 9.2, 9.3_

- [ ]\* 15.4 통합 테스트

  - 회원가입 → 로그인 → 구독 추가 → 구독 삭제 → 로그아웃 전체 플로우 테스트
  - Google SSO 로그인 플로우 테스트 (Mock OAuth)
  - _Requirements: 2.6, 3.3, 10.1, 10.4, 5.4_

- [ ] 16. 문서화 및 배포 준비
- [ ] 16.1 README 업데이트

  - Supabase 프로젝트 설정 가이드 추가
  - 환경 변수 설정 방법 문서화
  - Google OAuth 설정 가이드 추가
  - _Requirements: 1.1, 1.3_

- [ ] 16.2 환경 변수 검증

  - 앱 시작 시 필수 환경 변수 확인
  - 누락된 환경 변수가 있을 경우 명확한 오류 메시지 표시
  - _Requirements: 1.3_

- [ ] 16.3 보안 검토

  - API 키가 코드에 하드코딩되지 않았는지 확인
  - .env.local 파일이 .gitignore에 포함되었는지 확인
  - RLS 정책이 올바르게 적용되었는지 검증
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [ ] 17. Settings 화면에 로그아웃 기능 추가
  - Settings 화면에 [로그아웃] 버튼 추가
  - AuthContext.signOut() 호출
  - 로그아웃 확인 다이얼로그 표시
  - 로그아웃 성공 시 LoginScreen으로 이동
  - _Requirements: 5.4_
