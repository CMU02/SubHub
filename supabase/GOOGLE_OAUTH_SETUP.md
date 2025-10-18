# Google OAuth 설정 가이드

이 문서는 SubHub 앱에서 Google SSO(Single Sign-On) 로그인을 활성화하기 위한 설정 가이드입니다.

## 목차

1. [Google Cloud Console 설정](#1-google-cloud-console-설정)
2. [Supabase Dashboard 설정](#2-supabase-dashboard-설정)
3. [설정 확인](#3-설정-확인)
4. [문제 해결](#4-문제-해결)

---

## 1. Google Cloud Console 설정

### 1.1 Google Cloud 프로젝트 생성 또는 선택

1. [Google Cloud Console](https://console.cloud.google.com/)에 접속합니다
2. 기존 프로젝트를 선택하거나 새 프로젝트를 생성합니다
   - 새 프로젝트 생성: 상단의 프로젝트 선택 드롭다운 → "새 프로젝트" 클릭
   - 프로젝트 이름: `SubHub` (또는 원하는 이름)

### 1.2 OAuth Consent Screen 설정

1. 좌측 메뉴에서 **"APIs & Services"** → **"OAuth consent screen"** 선택
2. User Type 선택:

   - **External** 선택 (일반 사용자용)
   - "CREATE" 버튼 클릭

3. **App information** 입력:

   - **App name**: `SubHub`
   - **User support email**: 본인의 이메일 주소
   - **App logo** (선택사항): 앱 로고 이미지 업로드

4. **App domain** 입력 (선택사항):

   - **Application home page**: 앱 홈페이지 URL (있는 경우)
   - **Application privacy policy link**: 개인정보처리방침 URL
   - **Application terms of service link**: 이용약관 URL

5. **Developer contact information**:

   - **Email addresses**: 개발자 이메일 주소 입력

6. "SAVE AND CONTINUE" 클릭

7. **Scopes** 페이지:

   - 기본 스코프 유지 (email, profile, openid)
   - "SAVE AND CONTINUE" 클릭

8. **Test users** 페이지 (개발 중):

   - 테스트할 Google 계정 이메일 추가
   - "SAVE AND CONTINUE" 클릭

9. **Summary** 페이지:
   - 설정 내용 확인
   - "BACK TO DASHBOARD" 클릭

### 1.3 OAuth 2.0 클라이언트 ID 생성

1. 좌측 메뉴에서 **"APIs & Services"** → **"Credentials"** 선택
2. 상단의 **"+ CREATE CREDENTIALS"** 클릭 → **"OAuth client ID"** 선택

3. **Application type** 선택:

   - **Web application** 선택

4. **Name** 입력:

   - 이름: `SubHub Web Client` (또는 원하는 이름)

5. **Authorized redirect URIs** 설정:

   - "ADD URI" 클릭
   - 다음 형식의 URI 입력: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - 예시: `https://abcdefghijklmnop.supabase.co/auth/v1/callback`

   > **중요**: `<your-project-ref>`는 Supabase 프로젝트의 Reference ID입니다.
   > Supabase Dashboard → Settings → General → Reference ID에서 확인할 수 있습니다.

6. "CREATE" 버튼 클릭

7. **OAuth client created** 팝업이 표시됩니다:
   - **Client ID**: 복사하여 안전한 곳에 저장
   - **Client Secret**: 복사하여 안전한 곳에 저장
   - "OK" 클릭

> **보안 주의사항**: Client ID와 Client Secret은 절대 공개 저장소에 커밋하지 마세요!

---

## 2. Supabase Dashboard 설정

### 2.1 Supabase 프로젝트 접속

1. [Supabase Dashboard](https://app.supabase.com/)에 로그인
2. SubHub 프로젝트 선택

### 2.2 Google Provider 활성화

1. 좌측 메뉴에서 **"Authentication"** 클릭
2. **"Providers"** 탭 선택
3. Provider 목록에서 **"Google"** 찾기
4. Google 행의 오른쪽 토글 스위치 클릭하여 활성화

### 2.3 Google OAuth 자격 증명 입력

1. Google Provider 설정 모달이 열립니다
2. **Google Client ID** 입력:
   - Google Cloud Console에서 복사한 Client ID 붙여넣기
3. **Google Client Secret** 입력:
   - Google Cloud Console에서 복사한 Client Secret 붙여넣기

### 2.4 Redirect URL 확인

1. 설정 모달 하단의 **"Callback URL (for OAuth)"** 확인
2. 이 URL이 Google Cloud Console의 Authorized redirect URIs와 일치하는지 확인

   - 형식: `https://<your-project-ref>.supabase.co/auth/v1/callback`

3. 일치하지 않으면:
   - Google Cloud Console로 돌아가서 Authorized redirect URIs 수정
   - 또는 Supabase의 Callback URL을 복사하여 Google Cloud Console에 추가

### 2.5 설정 저장

1. 모든 정보 입력 후 **"Save"** 버튼 클릭
2. Google Provider가 활성화되었는지 확인 (토글이 켜진 상태)

---

## 3. 설정 확인

### 3.1 Supabase에서 확인

1. Supabase Dashboard → Authentication → Providers
2. Google Provider가 **Enabled** 상태인지 확인
3. Client ID가 올바르게 입력되었는지 확인 (마스킹되어 표시됨)

### 3.2 앱에서 테스트

1. SubHub 앱 실행
2. 로그인 화면에서 **"Sign in with Google"** 버튼 클릭
3. Google 계정 선택 화면이 표시되는지 확인
4. 계정 선택 후 권한 동의 화면이 표시되는지 확인
5. 동의 후 앱의 메인 화면으로 이동하는지 확인

### 3.3 Supabase Auth 로그 확인

1. Supabase Dashboard → Authentication → Logs
2. Google 로그인 시도가 기록되는지 확인
3. 에러가 있다면 로그에서 상세 내용 확인

---

## 4. 문제 해결

### 4.1 "redirect_uri_mismatch" 에러

**증상**: Google 로그인 시 "Error 400: redirect_uri_mismatch" 에러 발생

**원인**: Google Cloud Console의 Authorized redirect URIs와 실제 redirect URI가 일치하지 않음

**해결 방법**:

1. 에러 메시지에 표시된 redirect URI 확인
2. Google Cloud Console → Credentials → OAuth 2.0 Client IDs
3. 해당 클라이언트 ID 클릭하여 편집
4. Authorized redirect URIs에 정확한 URI 추가
5. 저장 후 다시 시도

### 4.2 "invalid_client" 에러

**증상**: Google 로그인 시 "invalid_client" 에러 발생

**원인**: Client ID 또는 Client Secret이 잘못 입력됨

**해결 방법**:

1. Google Cloud Console에서 Client ID와 Secret 다시 확인
2. Supabase Dashboard → Authentication → Providers → Google
3. Client ID와 Secret 다시 입력
4. 저장 후 다시 시도

### 4.3 "access_denied" 에러

**증상**: 사용자가 권한 동의를 거부하거나 취소함

**원인**: 사용자가 Google 로그인 과정에서 "취소" 버튼 클릭

**해결 방법**:

- 정상적인 동작입니다
- 앱에서는 이 경우 로그인 화면으로 돌아가고 에러 메시지를 표시하지 않습니다
- 사용자가 다시 시도할 수 있도록 안내

### 4.4 OAuth Consent Screen이 "Testing" 상태

**증상**: 테스트 사용자만 로그인 가능

**원인**: OAuth Consent Screen이 아직 "Testing" 상태

**해결 방법**:

1. Google Cloud Console → APIs & Services → OAuth consent screen
2. "PUBLISH APP" 버튼 클릭
3. 검토 과정이 필요할 수 있음 (일반적으로 1-2일 소요)
4. 검토 완료 전까지는 Test users에 추가된 계정만 로그인 가능

### 4.5 앱에서 Google 로그인 버튼이 작동하지 않음

**증상**: 버튼 클릭 시 아무 반응 없음

**확인 사항**:

1. `context/AuthProvider.tsx`에서 `signInWithGoogle()` 메서드가 올바르게 구현되었는지 확인
2. Supabase 클라이언트가 올바르게 초기화되었는지 확인
3. 네트워크 연결 상태 확인
4. 콘솔 로그에서 에러 메시지 확인

---

## 5. 추가 설정 (선택사항)

### 5.1 iOS 앱 설정 (네이티브 앱용)

iOS 네이티브 앱에서 Google 로그인을 사용하려면 추가 설정이 필요합니다:

1. Google Cloud Console에서 **iOS** 타입의 OAuth 2.0 Client ID 생성
2. Bundle ID 입력 (예: `com.yourcompany.subhub`)
3. iOS Client ID를 앱에 설정

### 5.2 Android 앱 설정 (네이티브 앱용)

Android 네이티브 앱에서 Google 로그인을 사용하려면 추가 설정이 필요합니다:

1. Google Cloud Console에서 **Android** 타입의 OAuth 2.0 Client ID 생성
2. Package name 입력 (예: `com.yourcompany.subhub`)
3. SHA-1 인증서 지문 입력
4. Android Client ID를 앱에 설정

> **참고**: Expo 앱의 경우 Web 타입 OAuth만으로도 충분히 작동합니다.

---

## 6. 보안 권장사항

1. **Client Secret 보호**:

   - Client Secret은 절대 클라이언트 코드에 포함하지 마세요
   - Supabase Dashboard에만 입력하고 안전하게 보관하세요

2. **Redirect URI 제한**:

   - 프로덕션 환경의 정확한 URI만 추가하세요
   - 와일드카드(\*) 사용을 피하세요

3. **스코프 최소화**:

   - 필요한 최소한의 권한만 요청하세요
   - 기본 스코프(email, profile, openid)로 충분합니다

4. **정기적인 검토**:
   - OAuth 자격 증명을 정기적으로 검토하고 갱신하세요
   - 사용하지 않는 클라이언트 ID는 삭제하세요

---

## 7. 참고 자료

- [Google OAuth 2.0 문서](https://developers.google.com/identity/protocols/oauth2)
- [Supabase Auth 문서](https://supabase.com/docs/guides/auth)
- [Supabase Google OAuth 가이드](https://supabase.com/docs/guides/auth/social-login/auth-google)

---

## 체크리스트

설정이 완료되었는지 확인하세요:

- [ ] Google Cloud Console에서 프로젝트 생성
- [ ] OAuth Consent Screen 설정 완료
- [ ] OAuth 2.0 Client ID 생성 (Web application)
- [ ] Authorized redirect URIs 추가
- [ ] Client ID와 Client Secret 복사
- [ ] Supabase Dashboard에서 Google Provider 활성화
- [ ] Client ID와 Secret 입력
- [ ] Redirect URL 일치 확인
- [ ] 앱에서 Google 로그인 테스트 성공
- [ ] Supabase Auth 로그에서 로그인 기록 확인

모든 항목이 체크되었다면 Google OAuth 설정이 완료되었습니다! 🎉
