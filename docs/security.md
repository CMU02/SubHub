# 보안 검토 보고서

이 문서는 SubHub 앱의 보안 검토 결과를 요약합니다.

## 검토 일자

2025년 10월 18일

## 검토 항목

### ✅ 1. API 키 관리

**검토 내용**: 코드에 API 키나 시크릿이 하드코딩되지 않았는지 확인

**결과**: 통과

- 모든 API 키는 환경 변수로 관리됨 (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`)
- 코드에 하드코딩된 실제 API 키 없음
- 문서와 예시에만 플레이스홀더 값 사용

**관련 파일**:

- `utils/supabase.ts`: 환경 변수에서 API 키 로드
- `utils/validateEnv.ts`: 환경 변수 검증 로직
- `.env.local`: 실제 API 키 저장 (Git에서 제외됨)

### ✅ 2. .gitignore 설정

**검토 내용**: 민감한 정보가 포함된 파일이 Git에 커밋되지 않도록 설정되었는지 확인

**결과**: 통과

- `.env*.local` 패턴이 `.gitignore`에 포함됨
- 모든 환경 변수 파일이 버전 관리에서 제외됨
- 네이티브 빌드 파일, 키 파일 등도 제외됨

**관련 파일**:

- `.gitignore`: 민감한 파일 패턴 정의

### ✅ 3. Row Level Security (RLS) 정책

**검토 내용**: 데이터베이스 테이블에 RLS가 활성화되고 올바른 정책이 적용되었는지 확인

**결과**: 통과

#### subscriptions 테이블

- **RLS 활성화**: ✅
- **정책**:
  - SELECT: 사용자는 자신의 구독만 조회 가능 (`auth.uid() = user_id`)
  - INSERT: 사용자는 자신의 user_id로만 구독 생성 가능
  - UPDATE: 사용자는 자신의 구독만 수정 가능
  - DELETE: 사용자는 자신의 구독만 삭제 가능

#### user_agreements 테이블

- **RLS 활성화**: ✅
- **정책**:
  - SELECT: 사용자는 자신의 약관 동의 기록만 조회 가능 (`auth.uid() = user_id`)
  - INSERT: 사용자는 자신의 user_id로만 약관 동의 기록 생성 가능

#### storage.objects (subscription_images 버킷)

- **정책**:
  - SELECT: 모든 사용자가 이미지 조회 가능 (public bucket)
  - INSERT: 인증된 사용자만 자신의 폴더에 업로드 가능 (`auth.uid() = foldername`)
  - UPDATE: 인증된 사용자만 자신의 이미지 수정 가능
  - DELETE: 인증된 사용자만 자신의 이미지 삭제 가능

### ✅ 4. 비밀번호 보안

**검토 내용**: 비밀번호가 안전하게 처리되는지 확인

**결과**: 통과

- Supabase Auth가 bcrypt로 비밀번호 자동 해싱
- 클라이언트에서 평문 비밀번호 저장하지 않음
- 최소 6자 이상 비밀번호 요구 (클라이언트 측 검증)
- 비밀번호는 HTTPS를 통해서만 전송됨

**관련 파일**:

- `context/AuthProvider.tsx`: 비밀번호 검증 및 Supabase Auth 호출
- `screens/SignUpScreen.tsx`: 비밀번호 입력 필드 (secureTextEntry)
- `screens/LoginScreen.tsx`: 비밀번호 입력 필드 (secureTextEntry)

### ✅ 5. 세션 관리

**검토 내용**: 사용자 세션이 안전하게 관리되는지 확인

**결과**: 통과

- JWT 토큰은 AsyncStorage에 암호화되어 저장
- 토큰 자동 갱신 활성화 (`autoRefreshToken: true`)
- 세션 만료 시 자동으로 로그인 화면으로 리디렉션
- 로그아웃 시 세션 완전 삭제

**관련 파일**:

- `utils/supabase.ts`: Supabase 클라이언트 설정
- `context/AuthProvider.tsx`: 세션 상태 관리

### ✅ 6. 파일 업로드 보안

**검토 내용**: 파일 업로드가 안전하게 처리되는지 확인

**결과**: 통과

- 파일 크기 제한: 5MB
- 허용 파일 형식: JPEG, PNG, WebP만
- 파일 경로에 사용자 UUID 포함 (`{user_uuid}/{date}_{random_id}/{filename}`)
- Storage 정책으로 사용자는 자신의 폴더에만 업로드 가능
- 업로드 전 클라이언트 측 검증 수행

**관련 파일**:

- `services/storageService.ts`: 파일 업로드 로직 및 검증
- `utils/imageCompressor.ts`: 이미지 압축

### ✅ 7. 입력 검증

**검토 내용**: 사용자 입력이 적절히 검증되는지 확인

**결과**: 통과

- 이메일 형식 검증 (정규식)
- 비밀번호 최소 길이 검증 (6자 이상)
- 비밀번호 확인 일치 검증
- 약관 동의 필수 체크
- 파일 크기 및 형식 검증
- SQL Injection 방지: Supabase 클라이언트가 자동으로 파라미터화된 쿼리 사용

**관련 파일**:

- `screens/SignUpScreen.tsx`: 회원가입 입력 검증
- `screens/LoginScreen.tsx`: 로그인 입력 검증
- `services/storageService.ts`: 파일 업로드 검증

### ✅ 8. 환경 변수 검증

**검토 내용**: 필수 환경 변수가 설정되었는지 앱 시작 시 확인하는지 검토

**결과**: 통과

- 앱 시작 시 필수 환경 변수 자동 검증
- 누락된 환경 변수가 있을 경우 명확한 오류 메시지 표시
- 오류 화면에 해결 방법 안내

**관련 파일**:

- `utils/validateEnv.ts`: 환경 변수 검증 로직
- `App.tsx`: 앱 시작 시 검증 수행

## 권장 사항

### 1. 프로덕션 배포 전 추가 검토 사항

- [ ] Supabase 프로젝트의 Rate Limiting 설정 확인
- [ ] CORS 설정 검토 (필요한 도메인만 허용)
- [ ] 데이터베이스 백업 정책 설정
- [ ] 모니터링 및 로깅 설정 (Sentry, Crashlytics 등)

### 2. 정기 보안 검토

- 분기별로 의존성 업데이트 및 보안 취약점 스캔 수행
- Supabase Dashboard에서 비정상적인 API 사용 패턴 모니터링
- RLS 정책 정기 검토 및 테스트

### 3. 사용자 교육

- 강력한 비밀번호 사용 권장
- 2단계 인증(2FA) 활성화 권장 (향후 구현 시)
- 의심스러운 활동 발견 시 즉시 비밀번호 변경 안내

## 결론

SubHub 앱은 현재 다음과 같은 보안 모범 사례를 준수하고 있습니다:

✅ API 키가 환경 변수로 안전하게 관리됨  
✅ 민감한 파일이 Git에서 제외됨  
✅ Row Level Security가 모든 테이블에 올바르게 적용됨  
✅ 비밀번호가 안전하게 해싱되어 저장됨  
✅ 세션이 안전하게 관리됨  
✅ 파일 업로드가 적절히 제한되고 검증됨  
✅ 사용자 입력이 검증됨  
✅ 환경 변수가 앱 시작 시 검증됨

**전체 평가**: 보안 요구사항 충족 ✅

프로덕션 배포 전에 위의 권장 사항을 검토하고 적용하는 것을 권장합니다.

---

**검토자**: Kiro AI Assistant  
**검토 일자**: 2025년 10월 18일
