# Google OAuth 설정 가이드

이 문서는 SubHub 앱에서 Google 로그인 기능을 사용하기 위한 OAuth 설정 방법을 안내합니다.

## 1. Google Cloud Console 설정

### 1.1 프로젝트 생성

1. [Google Cloud Console](https://console.cloud.google.com)에 접속합니다
2. 우측 상단의 프로젝트 선택 드롭다운을 클릭합니다
3. "New Project" 버튼을 클릭합니다
4. 다음 정보를 입력합니다:
   - **Project name**: SubHub (또는 원하는 이름)
   - **Organization**: 선택사항
5. "Create" 버튼을 클릭합니다

### 1.2 OAuth Consent Screen 설정

1. 좌측 메뉴에서 "APIs & Services" > "OAuth consent screen"을 선택합니다
2. User Type으로 "External"을 선택합니다
3. "Create" 버튼을 클릭합니다
4. **App information** 섹션에 다음 정보를 입력합니다:
   - **App name**: SubHub
   - **User support email**: 본인 이메일 주소
   - **App logo**: 선택사항 (앱 로고 이미지)
5. **App domain** 섹션 (선택사항):
   - **Application home page**: 앱 홈페이지 URL
   - **Application privacy policy link**: 개인정보처리방침 URL
   - **Application terms of service link**: 이용약관 URL
6. **Developer contact information**:
   - **Email addresses**: 본인 이메일 주소
7. "Save and Continue" 버튼을 클릭합니다

### 1.3 Scopes 설정

1. "Add or Remove Scopes" 버튼을 클릭합니다
2. 다음 스코프를 선택합니다:
   - `userinfo.email` - 사용자 이메일 주소 조회
   - `userinfo.profile` - 사용자 프로필 정보 조회
3. "Update" 버튼을 클릭합니다
4. "Save and Continue" 버튼을 클릭합니다

### 1.4 Test Users 추가 (개발 중)

개발 중에는 테스트 사용자만 Google 로그인을 사용할 수 있습니다.

1. "Add Users" 버튼을 클릭합니다
2. 테스트할 Google 계정 이메일 주소를 입력합니다
3. "Add" 버튼을 클릭합니다
4. "Save and Continue" 버튼을 클릭합니다

### 1.5 OAuth 2.0 Client ID 생성

1. 좌측 메뉴에서 "APIs & Services" > "Credentials"를 선택합니다
2. "Create Credentials" 버튼을 클릭하고 "OAuth 2.0 Client ID"를 선택합니다
3. Application type으로 "Web application"을 선택합니다
4. 다음 정보를 입력합니다:
   - **Name**: SubHub Web Client (또는 원하는 이름)
5. **Authorized redirect URIs** 섹션에서 "Add URI" 버튼을 클릭합니다
6. Supabase 프로젝트의 Redirect URI를 입력합니다:
   ```
   https://your-project-ref.supabase.co/auth/v1/callback
   ```
   (your-project-ref를 실제 Supabase 프로젝트 ID로 변경)
7. "Create" 버튼을 클릭합니다
8. 생성된 **Client ID**와 **Client Secret**을 복사하여 안전하게 보관합니다

## 2. Supabase에서 Google Provider 활성화

### 2.1 Google Provider 설정

1. [Supabase Dashboard](https://supabase.com/dashboard)에 로그인합니다
2. 프로젝트를 선택합니다
3. 좌측 메뉴에서 "Authentication" > "Providers"를 선택합니다
4. "Google" 제공자를 찾아 클릭합니다
5. "Enable Sign in with Google" 토글을 활성화합니다
6. 다음 정보를 입력합니다:
   - **Client ID**: Google Cloud Console에서 복사한 Client ID
   - **Client Secret**: Google Cloud Console에서 복사한 Client Secret
7. "Save" 버튼을 클릭합니다

### 2.2 Redirect URL 확인

Supabase의 Redirect URL은 다음 형식입니다:

```
https://your-project-ref.supabase.co/auth/v1/callback
```

이 URL이 Google Cloud Console의 Authorized redirect URIs에 정확히 일치하는지 확인하세요.

## 3. 앱에서 Google 로그인 구현

### 3.1 Google Sign-In 초기화

앱에서는 `utils/googleSignIn.ts` 파일에서 Google Sign-In을 초기화합니다:

```typescript
import { GoogleSignin } from "@react-native-google-signin/google-signin";

export function configureGoogleSignIn() {
  GoogleSignin.configure({
    webClientId: "YOUR_WEB_CLIENT_ID.apps.googleusercontent.com",
    offlineAccess: true,
  });
}
```

**주의**: `webClientId`는 Google Cloud Console에서 생성한 Web Client ID를 사용해야 합니다.

### 3.2 Google 로그인 플로우

1. 사용자가 "Google로 로그인" 버튼을 클릭합니다
2. Google Sign-In 화면이 표시됩니다
3. 사용자가 Google 계정을 선택하고 권한을 승인합니다
4. 앱이 ID Token을 받습니다
5. Supabase Auth에 ID Token을 전달하여 세션을 생성합니다

## 4. iOS 추가 설정 (선택사항)

iOS에서 Google 로그인을 사용하려면 추가 설정이 필요합니다.

### 4.1 iOS OAuth Client ID 생성

1. Google Cloud Console의 "Credentials" 페이지로 이동합니다
2. "Create Credentials" > "OAuth 2.0 Client ID"를 선택합니다
3. Application type으로 "iOS"를 선택합니다
4. 다음 정보를 입력합니다:
   - **Name**: SubHub iOS Client
   - **Bundle ID**: 앱의 Bundle ID (예: com.yourcompany.subhub)
5. "Create" 버튼을 클릭합니다

### 4.2 Info.plist 설정

`ios/SubHub/Info.plist` 파일에 URL Scheme을 추가합니다:

```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleTypeRole</key>
    <string>Editor</string>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>com.googleusercontent.apps.YOUR_IOS_CLIENT_ID</string>
    </array>
  </dict>
</array>
```

자세한 내용은 [Expo Google Sign-In 문서](https://docs.expo.dev/guides/google-authentication/)를 참조하세요.

## 5. 설정 검증

### 5.1 Supabase에서 확인

1. Supabase Dashboard의 "Authentication" > "Providers"로 이동합니다
2. Google 제공자가 활성화되어 있는지 확인합니다
3. Client ID와 Client Secret이 올바르게 입력되었는지 확인합니다

### 5.2 Google Cloud Console에서 확인

1. "APIs & Services" > "Credentials"로 이동합니다
2. 생성한 OAuth 2.0 Client ID를 클릭합니다
3. Authorized redirect URIs에 Supabase Redirect URL이 포함되어 있는지 확인합니다

### 5.3 앱에서 테스트

1. 앱을 실행합니다
2. 로그인 화면에서 "Google로 로그인" 버튼을 클릭합니다
3. Google 계정 선택 화면이 표시되는지 확인합니다
4. 계정을 선택하고 권한을 승인합니다
5. 앱에 로그인되는지 확인합니다

## 문제 해결

### Google 로그인 버튼을 클릭해도 반응이 없는 경우

**해결 방법**:

1. `webClientId`가 올바르게 설정되었는지 확인하세요
2. Google Sign-In이 초기화되었는지 확인하세요 (`App.tsx`의 `useEffect`)
3. 개발 서버를 재시작하세요

### "Invalid client" 오류

**해결 방법**:

1. Google Cloud Console에서 Client ID가 올바른지 확인하세요
2. Supabase Dashboard에서 Client ID와 Client Secret이 정확히 입력되었는지 확인하세요
3. 공백이나 특수문자가 포함되지 않았는지 확인하세요

### "Redirect URI mismatch" 오류

**해결 방법**:

1. Google Cloud Console의 Authorized redirect URIs를 확인하세요
2. Supabase Redirect URL과 정확히 일치하는지 확인하세요
3. `https://`가 포함되어 있는지 확인하세요
4. 끝에 슬래시(`/`)가 없는지 확인하세요

### "Access blocked: This app's request is invalid"

**해결 방법**:

1. OAuth Consent Screen이 올바르게 설정되었는지 확인하세요
2. 필수 정보(App name, User support email, Developer contact)가 모두 입력되었는지 확인하세요
3. 테스트 사용자로 추가된 계정으로 로그인하고 있는지 확인하세요

### iOS에서 Google 로그인 실패

**해결 방법**:

1. iOS OAuth Client ID가 생성되었는지 확인하세요
2. Bundle ID가 올바른지 확인하세요
3. Info.plist에 URL Scheme이 추가되었는지 확인하세요
4. `pod install`을 실행했는지 확인하세요

### "Passed nonce and nonce in id_token should either both exist or not" 에러

**증상**: iOS에서 Google 로그인 시 Supabase 인증 에러 발생

**원인**: Supabase의 `signInWithIdToken` 메서드가 `nonce` 파라미터를 요구하지만 전달되지 않음

**해결 방법**:

이 문제는 이미 `utils/googleSignIn.ts`에서 해결되었습니다:

```typescript
import * as Crypto from "expo-crypto";

// nonce 생성
const nonce = await Crypto.digestStringAsync(
  Crypto.CryptoDigestAlgorithm.SHA256,
  Math.random().toString()
);

// Supabase 인증 시 nonce 전달
const { data, error } = await supabase.auth.signInWithIdToken({
  provider: "google",
  token: userInfo.data.idToken,
  nonce, // iOS에서 필수
});
```

만약 여전히 에러가 발생한다면:

1. `expo-crypto` 패키지가 설치되었는지 확인: `npm install expo-crypto`
2. 앱을 완전히 종료하고 재시작
3. 개발 서버 재시작: `npm start -- --clear`

## 프로덕션 배포 시 주의사항

### Publishing Status 변경

개발이 완료되면 OAuth Consent Screen의 Publishing Status를 "In Production"으로 변경해야 합니다:

1. Google Cloud Console의 "OAuth consent screen"으로 이동합니다
2. "Publish App" 버튼을 클릭합니다
3. 확인 메시지를 읽고 "Confirm" 버튼을 클릭합니다

**주의**: 프로덕션으로 변경하면 Google의 검토를 받아야 할 수 있습니다.

### 테스트 사용자 제한 해제

프로덕션으로 변경하면 모든 Google 계정으로 로그인할 수 있습니다. 테스트 사용자 제한이 해제됩니다.

## 다음 단계

Google OAuth 설정이 완료되었다면:

1. [개발 가이드](development_guide.md)를 참조하여 앱을 실행하세요
2. 앱에서 Google 로그인 기능을 테스트하세요
