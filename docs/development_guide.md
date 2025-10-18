# 개발 가이드

이 문서는 SubHub 앱 개발을 위한 환경 설정 및 개발 워크플로우를 안내합니다.

## 개발 환경 설정

### 필수 도구

- **Node.js**: 18.x 이상
- **npm**: 9.x 이상 (또는 yarn)
- **Expo CLI**: 최신 버전
- **Git**: 버전 관리

### iOS 개발 (macOS만 해당)

- **Xcode**: 14.0 이상
- **CocoaPods**: 1.11 이상
- **iOS Simulator**: Xcode에 포함

### Android 개발

- **Android Studio**: 최신 버전
- **JDK**: 17
- **Android SDK**: API Level 33 이상
- **Android Emulator**: Android Studio에 포함

## 프로젝트 설정

### 1. 저장소 클론

```bash
git clone <repository-url>
cd SubHub
```

### 2. 의존성 설치

```bash
# npm 사용
npm install

# 또는 yarn 사용
yarn install
```

### 3. iOS 의존성 설치 (iOS 개발 시)

```bash
cd ios
pod install
cd ..
```

### 4. 환경 변수 설정

프로젝트 루트에 `.env.local` 파일을 생성하고 다음 내용을 추가합니다:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

자세한 내용은 [환경 변수 설정 가이드](environment_setup.md)를 참조하세요.

## 개발 서버 실행

### Expo 개발 서버 시작

```bash
npm start
```

이 명령어는 Expo 개발 서버를 시작하고 QR 코드를 표시합니다.

### 플랫폼별 실행

#### iOS 시뮬레이터

```bash
npm run ios
```

또는 Expo 개발 서버에서 `i` 키를 누릅니다.

#### Android 에뮬레이터

```bash
npm run android
```

또는 Expo 개발 서버에서 `a` 키를 누릅니다.

#### 웹 브라우저

```bash
npm run web
```

또는 Expo 개발 서버에서 `w` 키를 누릅니다.

**주의**: 웹 버전은 제한적으로 지원됩니다.

### 실제 기기에서 실행

1. iOS 또는 Android 기기에 Expo Go 앱을 설치합니다
2. 개발 서버가 실행 중인 상태에서 QR 코드를 스캔합니다
3. Expo Go 앱에서 프로젝트가 열립니다

## 개발 워크플로우

### 1. 기능 개발

```bash
# 새 브랜치 생성
git checkout -b feature/new-feature

# 코드 작성 및 테스트
# ...

# 변경사항 커밋
git add .
git commit -m "feat: Add new feature"

# 원격 저장소에 푸시
git push origin feature/new-feature
```

### 2. 코드 스타일

프로젝트는 TypeScript strict 모드를 사용합니다. 다음 규칙을 따라주세요:

- **들여쓰기**: 2 spaces
- **따옴표**: 작은따옴표 (`'`) 또는 백틱 (`` ` ``)
- **세미콜론**: 사용
- **타입**: 명시적으로 정의

### 3. 컴포넌트 작성

```typescript
// 1. Imports
import React, { useState } from "react";
import styled from "styled-components/native";

// 2. Types
interface MyComponentProps {
  title: string;
}

// 3. Styled Components
const Container = styled.View`
  flex: 1;
`;

// 4. Component
export default function MyComponent({ title }: MyComponentProps) {
  const [state, setState] = useState();

  return <Container>{/* UI */}</Container>;
}
```

### 4. 서비스 작성

```typescript
// services/myService.ts
import { supabase } from "../utils/supabase";
import { handleError } from "../utils/errorHandler";

export async function getData(userId: string) {
  try {
    const { data, error } = await supabase
      .from("table_name")
      .select("*")
      .eq("user_id", userId);

    if (error) throw error;
    return data;
  } catch (error) {
    throw new Error(handleError(error));
  }
}
```

## 디버깅

### React Native Debugger

1. [React Native Debugger](https://github.com/jhen0409/react-native-debugger)를 설치합니다
2. 앱을 실행하고 개발자 메뉴를 엽니다:
   - iOS: `Cmd + D`
   - Android: `Cmd + M` (macOS) 또는 `Ctrl + M` (Windows/Linux)
3. "Debug" 옵션을 선택합니다

### Console Logs

```typescript
// 개발 중에만 로그 출력
if (__DEV__) {
  console.log("Debug info:", data);
}
```

### Expo DevTools

Expo 개발 서버 실행 시 자동으로 브라우저에서 DevTools가 열립니다.

- **Logs**: 앱의 콘솔 로그 확인
- **Performance**: 성능 모니터링
- **Network**: 네트워크 요청 확인

## 빌드

### 개발 빌드

```bash
# iOS
eas build --profile development --platform ios

# Android
eas build --profile development --platform android
```

### 프로덕션 빌드

```bash
# iOS
eas build --profile production --platform ios

# Android
eas build --profile production --platform android
```

**주의**: EAS Build를 사용하려면 Expo 계정이 필요합니다.

## 테스트

### 단위 테스트 (향후 추가 예정)

```bash
npm test
```

### E2E 테스트 (향후 추가 예정)

```bash
npm run test:e2e
```

## 유용한 명령어

### 캐시 클리어

```bash
# Expo 캐시 클리어
npx expo start --clear

# npm 캐시 클리어
npm cache clean --force

# iOS 빌드 캐시 클리어
cd ios
rm -rf Pods Podfile.lock
pod install
cd ..
```

### 의존성 업데이트

```bash
# 모든 의존성 업데이트
npm update

# 특정 패키지 업데이트
npm install <package-name>@latest
```

### TypeScript 타입 체크

```bash
npx tsc --noEmit
```

## 개발 팁

### 1. Hot Reload

코드를 수정하면 자동으로 앱이 리로드됩니다. Fast Refresh가 활성화되어 있습니다.

### 2. 개발자 메뉴

- **iOS**: `Cmd + D`
- **Android**: `Cmd + M` (macOS) 또는 `Ctrl + M` (Windows/Linux)

개발자 메뉴에서 다음 기능을 사용할 수 있습니다:

- Reload
- Debug
- Show Performance Monitor
- Show Element Inspector

### 3. 환경 변수 변경 시

환경 변수를 변경한 후에는 개발 서버를 재시작해야 합니다:

```bash
# 개발 서버 중지 (Ctrl + C)
# 개발 서버 재시작
npm start
```

### 4. Supabase 데이터 확인

Supabase Dashboard에서 실시간으로 데이터를 확인할 수 있습니다:

- Table Editor: 테이블 데이터 조회/수정
- SQL Editor: SQL 쿼리 실행
- Logs: API 요청 로그 확인

### 5. 이미지 최적화

이미지를 추가할 때는 다음을 고려하세요:

- 적절한 해상도 사용 (1x, 2x, 3x)
- WebP 형식 사용 (용량 절감)
- 이미지 압축 (앱에서 자동으로 압축됨)

## 문제 해결

일반적인 문제는 [문제 해결 가이드](troubleshooting.md)를 참조하세요.

### Metro Bundler 오류

```bash
# Metro 캐시 클리어
npx expo start --clear
```

### iOS 빌드 오류

```bash
# CocoaPods 재설치
cd ios
rm -rf Pods Podfile.lock
pod install
cd ..
```

### Android 빌드 오류

```bash
# Gradle 캐시 클리어
cd android
./gradlew clean
cd ..
```

## 다음 단계

개발 환경이 준비되었다면:

1. [프로젝트 구조](project_structure.md)를 이해하세요
2. 기능을 개발하고 테스트하세요
3. [문제 해결 가이드](troubleshooting.md)를 참조하세요
