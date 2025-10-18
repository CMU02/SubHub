# 프로젝트 구조

이 문서는 SubHub 앱의 코드 구조와 아키텍처를 설명합니다.

## 디렉토리 구조

```
SubHub/
├── assets/              # 정적 리소스
│   ├── fonts/          # Paperlogy 폰트 파일
│   └── images/         # 이미지 파일
├── components/          # 재사용 가능한 UI 컴포넌트
│   ├── camera-capture/ # 카메라 관련 컴포넌트
│   ├── choose-subscription-source/ # 구독 소스 선택 컴포넌트
│   ├── home/           # 홈 화면 컴포넌트
│   ├── EmptyState.tsx  # 빈 상태 컴포넌트
│   ├── FontLoader.tsx  # 폰트 로더
│   ├── LeftButton.tsx  # 좌측 버튼
│   └── Toast.tsx       # 토스트 메시지
├── context/            # React Context Providers
│   ├── AuthProvider.tsx    # 인증 상태 관리
│   ├── ThemeProvider.tsx   # 테마 관리
│   └── ToastProvider.tsx   # 토스트 메시지 관리
├── docs/               # 프로젝트 문서
│   ├── environment_setup.md
│   ├── supabase_setup.md
│   ├── supabase_storage.md
│   ├── google_oauth_setup.md
│   ├── project_structure.md
│   ├── development_guide.md
│   └── troubleshooting.md
├── navigations/        # 네비게이션 설정
│   ├── AppNaviContainer.tsx # 루트 네비게이션 컨테이너
│   ├── AuthStack.tsx        # 인증 화면 스택
│   └── MainStack.tsx        # 메인 화면 스택
├── screens/            # 화면 컴포넌트
│   ├── LoginScreen.tsx      # 로그인 화면
│   ├── SignUpScreen.tsx     # 회원가입 화면
│   ├── Home.tsx            # 홈 화면
│   ├── AddSubscription.tsx # 구독 추가 화면
│   ├── CameraCapture.tsx   # 카메라 캡처 화면
│   ├── ChooseSubscriptionSource.tsx # 구독 소스 선택 화면
│   ├── NotificationList.tsx # 알림 목록 화면
│   └── Settings.tsx        # 설정 화면
├── services/           # 비즈니스 로직 레이어
│   ├── subscriptionService.ts  # 구독 CRUD
│   ├── storageService.ts       # 이미지 업로드
│   └── userAgreementService.ts # 약관 동의
├── types/              # TypeScript 타입 정의
│   └── Theme.ts        # 테마 타입
├── utils/              # 유틸리티 함수
│   ├── supabase.ts         # Supabase 클라이언트
│   ├── errorHandler.ts     # 에러 처리
│   ├── validateEnv.ts      # 환경 변수 검증
│   ├── googleSignIn.ts     # Google Sign-In 설정
│   ├── imageCompressor.ts  # 이미지 압축
│   └── ColorTheme.ts       # 테마 색상
├── .env.local          # 환경 변수 (Git에서 제외)
├── .gitignore          # Git 제외 파일
├── App.tsx             # 루트 컴포넌트
├── app.json            # Expo 설정
├── index.ts            # 앱 진입점
├── package.json        # 의존성 관리
├── tsconfig.json       # TypeScript 설정
├── README.md           # 프로젝트 소개
└── SECURITY.md         # 보안 가이드
```

## 아키텍처 패턴

### 1. 컴포넌트 계층 구조

```
App.tsx (루트)
├── FontLoader (폰트 로딩)
├── SafeAreaProvider (안전 영역)
├── ThemeProvider (테마 관리)
├── ToastProvider (토스트 메시지)
├── AuthProvider (인증 상태)
└── AppNaviContainer (네비게이션)
    ├── AuthStack (인증 화면)
    │   ├── LoginScreen
    │   └── SignUpScreen
    └── MainStack (메인 화면)
        ├── Home
        ├── AddSubscription
        ├── CameraCapture
        ├── ChooseSubscriptionSource
        ├── NotificationList
        └── Settings
```

### 2. 데이터 흐름

```
UI Components (screens/)
    ↓ 사용자 액션
Services (services/)
    ↓ API 호출
Supabase Client (utils/supabase.ts)
    ↓ HTTP 요청
Supabase Backend
    ↓ 응답
Services
    ↓ 데이터 변환
Context Providers (context/)
    ↓ 상태 업데이트
UI Components (리렌더링)
```

### 3. 상태 관리

SubHub는 React Context API를 사용하여 전역 상태를 관리합니다:

- **AuthProvider**: 사용자 인증 상태 (로그인, 로그아웃, 세션)
- **ThemeProvider**: 테마 설정 (라이트/다크 모드)
- **ToastProvider**: 토스트 메시지 표시

## 주요 디렉토리 설명

### `/components`

재사용 가능한 UI 컴포넌트를 포함합니다.

**규칙**:

- 컴포넌트는 PascalCase로 명명합니다
- 기능별로 하위 디렉토리로 구성합니다
- styled-components를 사용하여 스타일링합니다

**예시**:

```typescript
// components/EmptyState.tsx
import styled from "styled-components/native";

const Container = styled.View`
  flex: 1;
  justify-content: center;
  align-items: center;
`;

export default function EmptyState({ message }: { message: string }) {
  return (
    <Container>
      <Text>{message}</Text>
    </Container>
  );
}
```

### `/screens`

전체 화면을 나타내는 컴포넌트를 포함합니다.

**규칙**:

- 화면 컴포넌트는 `Screen` 접미사를 사용합니다 (예: `LoginScreen.tsx`)
- 또는 화면 이름만 사용합니다 (예: `Home.tsx`)
- 네비게이션 props를 받습니다

**예시**:

```typescript
// screens/Home.tsx
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { MainStackList } from '../navigations/MainStack';

type HomeScreenNavigationProp = NativeStackNavigationProp<MainStackList, 'Home'>;

export default function Home() {
  const navigation = useNavigation<HomeScreenNavigationProp>();

  return (
    // 화면 UI
  );
}
```

### `/services`

비즈니스 로직과 API 호출을 담당하는 서비스 레이어입니다.

**규칙**:

- 서비스는 `Service` 접미사를 사용합니다
- Supabase 클라이언트를 사용하여 API 호출합니다
- 에러 처리를 포함합니다

**예시**:

```typescript
// services/subscriptionService.ts
import { supabase } from "../utils/supabase";

export async function getSubscriptions(userId: string) {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}
```

### `/context`

React Context Providers를 포함합니다.

**규칙**:

- Provider는 `Provider` 접미사를 사용합니다
- Context와 Hook을 함께 export합니다
- TypeScript 타입을 정의합니다

**예시**:

```typescript
// context/AuthProvider.tsx
import { createContext, useContext, useState } from "react";

interface AuthContextType {
  user: User | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // Provider 구현
}
```

### `/navigations`

React Navigation 설정을 포함합니다.

**규칙**:

- Stack Navigator는 `Stack` 접미사를 사용합니다
- 라우트 타입을 정의합니다
- 네비게이션 옵션을 설정합니다

**예시**:

```typescript
// navigations/MainStack.tsx
import { createNativeStackNavigator } from "@react-navigation/native-stack";

export type MainStackList = {
  Home: undefined;
  AddSubscription: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<MainStackList>();

export default function MainStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Home" component={Home} />
      <Stack.Screen name="AddSubscription" component={AddSubscription} />
      <Stack.Screen name="Settings" component={Settings} />
    </Stack.Navigator>
  );
}
```

### `/utils`

유틸리티 함수와 헬퍼를 포함합니다.

**규칙**:

- 재사용 가능한 함수를 작성합니다
- 순수 함수를 지향합니다
- 명확한 함수명을 사용합니다

**예시**:

```typescript
// utils/errorHandler.ts
export function handleError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "알 수 없는 오류가 발생했습니다";
}
```

## 스타일링 규칙

### styled-components 사용

```typescript
import styled from "styled-components/native";
import { View, Text } from "react-native";

// 컴포넌트 래핑
const Container = styled(View)`
  flex: 1;
  padding: 20px;
`;

const Title = styled(Text)`
  font-size: 24px;
  font-weight: bold;
  color: ${(props) => props.theme.text};
`;
```

### 테마 사용

```typescript
import { useColors } from "../context/ThemeProvider";

export default function MyComponent() {
  const theme = useColors();

  return (
    <View style={{ backgroundColor: theme.bg }}>
      <Text style={{ color: theme.text }}>Hello</Text>
    </View>
  );
}
```

## 네이밍 규칙

### 파일명

- 컴포넌트: PascalCase (예: `EmptyState.tsx`)
- 유틸리티: camelCase (예: `errorHandler.ts`)
- 타입: PascalCase (예: `Theme.ts`)

### 변수명

- 컴포넌트: PascalCase (예: `EmptyState`)
- 함수: camelCase (예: `getSubscriptions`)
- 상수: UPPER_SNAKE_CASE (예: `MAX_FILE_SIZE`)
- Hook: camelCase with `use` prefix (예: `useAuth`)

### 타입명

- Interface: PascalCase (예: `AuthContextType`)
- Type: PascalCase (예: `MainStackList`)

## 코드 구성 패턴

### 컴포넌트 파일 구조

```typescript
// 1. Imports
import React from "react";
import styled from "styled-components/native";
import { View, Text } from "react-native";

// 2. Types
interface MyComponentProps {
  title: string;
  onPress: () => void;
}

// 3. Styled Components
const Container = styled(View)`
  flex: 1;
`;

const Title = styled(Text)`
  font-size: 24px;
`;

// 4. Component
export default function MyComponent({ title, onPress }: MyComponentProps) {
  // Hooks
  const [state, setState] = useState();

  // Effects
  useEffect(() => {
    // ...
  }, []);

  // Handlers
  const handlePress = () => {
    // ...
  };

  // Render
  return (
    <Container>
      <Title>{title}</Title>
    </Container>
  );
}
```

## 다음 단계

프로젝트 구조를 이해했다면:

1. [개발 가이드](development_guide.md)를 참조하여 개발을 시작하세요
2. 코드 작성 시 위의 규칙을 따라주세요
