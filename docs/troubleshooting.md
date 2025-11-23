# 문제 해결 가이드

이 문서는 SubHub 앱 개발 중 자주 발생하는 문제와 해결 방법을 안내합니다.

## 환경 변수 관련

### 환경 변수가 인식되지 않는 경우

**증상**:

```
⚠️ Supabase 환경 변수가 설정되지 않았습니다
```

**해결 방법**:

1. `.env.local` 파일이 프로젝트 루트에 있는지 확인하세요
2. 파일 이름이 정확히 `.env.local`인지 확인하세요 (`.env` 아님)
3. 환경 변수가 `EXPO_PUBLIC_` 접두사로 시작하는지 확인하세요
4. 개발 서버를 재시작하세요:
   ```bash
   # Ctrl + C로 서버 중지
   npm start
   ```

### 환경 변수 값이 잘못된 경우

**증상**:

```
Error: Invalid Supabase URL
```

**해결 방법**:

1. Supabase Dashboard에서 올바른 값을 다시 확인하세요
2. URL에 `https://`가 포함되어 있는지 확인하세요
3. 값에 공백이나 따옴표가 없는지 확인하세요
4. 예시:

   ```bash
   # 올바른 형식
   EXPO_PUBLIC_SUPABASE_URL=https://abc123.supabase.co

   # 잘못된 형식
   EXPO_PUBLIC_SUPABASE_URL="https://abc123.supabase.co"  # 따옴표 제거
   EXPO_PUBLIC_SUPABASE_URL= https://abc123.supabase.co   # 공백 제거
   ```

## Supabase 관련

### 데이터베이스 연결 실패

**증상**:

```
Error: Failed to fetch
```

**해결 방법**:

1. 인터넷 연결을 확인하세요
2. Supabase 프로젝트가 활성 상태인지 확인하세요
3. Supabase Dashboard에서 프로젝트 상태를 확인하세요
4. API URL과 Anon Key가 올바른지 확인하세요

### RLS 정책 오류

**증상**:

```
Error: new row violates row-level security policy
```

**해결 방법**:

1. 사용자가 로그인되어 있는지 확인하세요
2. RLS 정책이 올바르게 설정되었는지 확인하세요:
   ```sql
   -- RLS 정책 확인
   SELECT * FROM pg_policies WHERE tablename = 'subscriptions';
   ```
3. `user_id`가 현재 로그인한 사용자의 ID와 일치하는지 확인하세요

### 이미지 업로드 실패

**증상**:

```
Error: 이미지 업로드에 실패했습니다
```

**해결 방법**:

1. 파일 크기가 5MB 이하인지 확인하세요
2. 파일 형식이 JPEG, PNG, WebP 중 하나인지 확인하세요
3. Storage Bucket이 생성되었는지 확인하세요
4. Storage 정책이 올바르게 설정되었는지 확인하세요
5. 사용자가 로그인되어 있는지 확인하세요

## Google 로그인 관련

### Google 로그인 버튼을 클릭해도 반응이 없는 경우

**해결 방법**:

1. `webClientId`가 올바르게 설정되었는지 확인하세요
2. Google Sign-In이 초기화되었는지 확인하세요 (`App.tsx`의 `useEffect`)
3. 개발 서버를 재시작하세요
4. 앱을 완전히 종료하고 다시 실행하세요

### "Invalid client" 오류

**해결 방법**:

1. Google Cloud Console에서 Client ID가 올바른지 확인하세요
2. Supabase Dashboard에서 Client ID와 Client Secret이 정확히 입력되었는지 확인하세요
3. 공백이나 특수문자가 포함되지 않았는지 확인하세요

### "Redirect URI mismatch" 오류

**해결 방법**:

1. Google Cloud Console의 Authorized redirect URIs를 확인하세요
2. Supabase Redirect URL과 정확히 일치하는지 확인하세요:
   ```
   https://your-project-ref.supabase.co/auth/v1/callback
   ```
3. `https://`가 포함되어 있는지 확인하세요
4. 끝에 슬래시(`/`)가 없는지 확인하세요

### "Access blocked: This app's request is invalid"

**해결 방법**:

1. OAuth Consent Screen이 올바르게 설정되었는지 확인하세요
2. 필수 정보(App name, User support email, Developer contact)가 모두 입력되었는지 확인하세요
3. 테스트 사용자로 추가된 계정으로 로그인하고 있는지 확인하세요

## 빌드 관련

### iOS 빌드 오류

**증상**:

```
Error: CocoaPods could not find compatible versions for pod
```

**해결 방법**:

```bash
# CocoaPods 캐시 클리어 및 재설치
cd ios
rm -rf Pods Podfile.lock
pod deintegrate
pod install
cd ..
```

### Android 빌드 오류

**증상**:

```
Error: Execution failed for task ':app:mergeDebugResources'
```

**해결 방법**:

```bash
# Gradle 캐시 클리어
cd android
./gradlew clean
cd ..

# 또는 전체 빌드 폴더 삭제
rm -rf android/app/build
```

### Metro Bundler 오류

**증상**:

```
Error: Unable to resolve module
```

**해결 방법**:

```bash
# Metro 캐시 클리어
npx expo start --clear

# 또는
rm -rf node_modules
npm install
npx expo start --clear
```

## 네트워크 관련

### "Network request failed" 오류

**해결 방법**:

1. 인터넷 연결을 확인하세요
2. 방화벽이나 VPN이 연결을 차단하지 않는지 확인하세요
3. Supabase 서비스 상태를 확인하세요: [status.supabase.com](https://status.supabase.com)
4. 로컬 네트워크에서 Supabase URL에 접근 가능한지 확인하세요

### CORS 오류 (웹에서만 발생)

**증상**:

```
Error: CORS policy: No 'Access-Control-Allow-Origin' header
```

**해결 방법**:

웹 버전은 제한적으로 지원됩니다. 모바일 앱에서 테스트하세요.

## 인증 관련

### 세션 만료

**증상**:

```
Error: JWT expired
```

**해결 방법**:

1. 앱을 재시작하세요 (자동으로 토큰 갱신)
2. 로그아웃 후 다시 로그인하세요
3. Supabase Auth 설정에서 토큰 만료 시간을 확인하세요

### 로그인 후 바로 로그아웃되는 경우

**해결 방법**:

1. AsyncStorage가 올바르게 작동하는지 확인하세요
2. 앱 권한을 확인하세요 (iOS: 설정 > SubHub)
3. 앱 데이터를 삭제하고 재설치하세요

## 카메라 관련

### 카메라 권한 오류

**증상**:

```
Error: Camera permission not granted
```

**해결 방법**:

1. 기기 설정에서 카메라 권한을 확인하세요:
   - iOS: 설정 > SubHub > 카메라
   - Android: 설정 > 앱 > SubHub > 권한 > 카메라
2. 앱을 재시작하세요
3. 권한을 거부한 경우 앱을 재설치하세요

### ML Kit 텍스트 인식 실패

**증상**:

```
Error: Text recognition failed
```

**해결 방법**:

1. 이미지가 선명한지 확인하세요
2. 조명이 충분한지 확인하세요
3. 텍스트가 명확하게 보이는지 확인하세요
4. 다른 이미지로 다시 시도하세요

## 성능 관련

### 앱이 느린 경우

**해결 방법**:

1. 개발 모드가 아닌 프로덕션 빌드를 사용하세요
2. 불필요한 리렌더링을 줄이세요 (`React.memo`, `useMemo`, `useCallback` 사용)
3. 이미지를 최적화하세요 (크기, 형식)
4. 네트워크 요청을 최소화하세요 (캐싱 사용)

### 메모리 부족 오류

**해결 방법**:

1. 큰 이미지를 압축하세요
2. 사용하지 않는 컴포넌트를 언마운트하세요
3. 메모리 누수를 확인하세요 (useEffect cleanup)

## 기타

### TypeScript 오류

**증상**:

```
Error: Type 'X' is not assignable to type 'Y'
```

**해결 방법**:

1. 타입 정의를 확인하세요
2. `any` 타입 사용을 피하세요
3. TypeScript 버전을 확인하세요
4. `tsconfig.json` 설정을 확인하세요

### 폰트가 로드되지 않는 경우

**증상**: 기본 시스템 폰트가 표시됨

**해결 방법**:

1. `FontLoader` 컴포넌트가 올바르게 래핑되어 있는지 확인하세요
2. 폰트 파일이 `assets/fonts/` 디렉토리에 있는지 확인하세요
3. 폰트 이름이 올바른지 확인하세요 (예: `Paperlogy-Medium`)

### 다크 모드가 작동하지 않는 경우

**해결 방법**:

1. `ThemeProvider`가 올바르게 래핑되어 있는지 확인하세요
2. `useColors()` 훅을 사용하고 있는지 확인하세요
3. AsyncStorage에 테마 설정이 저장되는지 확인하세요

## 도움 요청

위의 해결 방법으로 문제가 해결되지 않는 경우:

1. **GitHub Issues**: 버그 리포트 또는 기능 제안
2. **Supabase Discord**: Supabase 관련 문제
3. **Expo Forums**: Expo 관련 문제
4. **Stack Overflow**: 일반적인 React Native 문제

문제를 보고할 때 다음 정보를 포함하세요:

- 오류 메시지 전체
- 재현 단계
- 환경 정보 (OS, Node 버전, Expo 버전)
- 스크린샷 (가능한 경우)

## 추가 리소스

- [Expo 문서](https://docs.expo.dev/)
- [React Native 문서](https://reactnative.dev/docs/getting-started)
- [Supabase 문서](https://supabase.com/docs)
- [React Navigation 문서](https://reactnavigation.org/docs/getting-started)
