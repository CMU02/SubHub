# 환경 변수 설정 가이드

이 문서는 SubHub 앱을 실행하기 위한 환경 변수 설정 방법을 안내합니다.

## 사전 요구사항

- Node.js 18.x 이상
- npm 또는 yarn
- iOS 개발: Xcode 14.0 이상, CocoaPods
- Android 개발: Android Studio, JDK 17
- Expo CLI

## 환경 변수 파일 생성

프로젝트 루트 디렉토리에 `.env.local` 파일을 생성합니다:

```bash
touch .env.local
```

## 필수 환경 변수

다음 환경 변수를 `.env.local` 파일에 추가하세요:

```bash
# Supabase 설정
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 환경 변수 값 확인 방법

1. [Supabase Dashboard](https://supabase.com/dashboard)에 로그인합니다
2. 프로젝트를 선택합니다
3. 좌측 메뉴에서 "Settings" > "API"로 이동합니다
4. 다음 정보를 복사합니다:
   - **Project URL**: `EXPO_PUBLIC_SUPABASE_URL`에 입력
   - **anon public key**: `EXPO_PUBLIC_SUPABASE_ANON_KEY`에 입력

## 환경 변수 검증

앱 시작 시 필수 환경 변수가 자동으로 검증됩니다. 누락된 환경 변수가 있을 경우 다음과 같은 오류 화면이 표시됩니다:

```
⚠️ 필수 환경 변수가 설정되지 않았습니다

누락된 환경 변수:
  - EXPO_PUBLIC_SUPABASE_URL (Supabase 프로젝트 URL)
  - EXPO_PUBLIC_SUPABASE_ANON_KEY (Supabase Anon Key)

해결 방법:
1. 프로젝트 루트에 .env.local 파일을 생성하세요
2. 다음 환경 변수를 추가하세요:
   ...
```

## 보안 주의사항

⚠️ **중요**: `.env.local` 파일은 절대 Git에 커밋하지 마세요!

- `.env.local` 파일은 이미 `.gitignore`에 포함되어 있습니다
- API 키를 코드에 하드코딩하지 마세요
- 환경 변수는 `EXPO_PUBLIC_` 접두사를 사용하여 클라이언트에서 접근 가능합니다

## 문제 해결

### 환경 변수가 인식되지 않는 경우

1. 파일 이름이 정확히 `.env.local`인지 확인하세요
2. 파일이 프로젝트 루트 디렉토리에 있는지 확인하세요
3. 개발 서버를 재시작하세요:
   ```bash
   # 개발 서버 중지 (Ctrl + C)
   # 개발 서버 재시작
   npm start
   ```

### 환경 변수 값이 잘못된 경우

1. Supabase Dashboard에서 올바른 값을 다시 확인하세요
2. URL에 `https://`가 포함되어 있는지 확인하세요
3. 값에 공백이나 따옴표가 없는지 확인하세요

## 다음 단계

환경 변수 설정이 완료되었다면:

1. [Supabase 설정](supabase_setup.md)으로 이동하여 데이터베이스를 설정하세요
2. [개발 가이드](development_guide.md)를 참조하여 앱을 실행하세요
