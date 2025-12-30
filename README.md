# SubHub

> 흩어진 구독 서비스, 하나로 모아보세요

SubHub는 여러분의 모든 구독 서비스를 한눈에 관리할 수 있는 스마트한 모바일 앱입니다. Netflix, YouTube Premium, Spotify 등 매달 결제하는 서비스들을 잊지 않고 효율적으로 관리하세요.

## ✨ 핵심 기능

### 📱 간편한 구독 관리

구독 서비스를 추가하고, 결제일과 금액을 한눈에 확인하세요. 더 이상 어떤 서비스에 얼마를 쓰는지 헷갈리지 않습니다.

### 📷 스마트 캡처

카메라로 영수증을 찍거나 갤러리에서 이미지를 선택하면 ML Kit이 자동으로 텍스트를 인식합니다. 일일이 입력할 필요 없이 빠르게 구독을 등록하세요.

### � 스마트 알림

결제일을 잊지 않도록 미리 알림을 받으세요. 알림 시간과 전송 시점을 자유롭게 설정할 수 있습니다.

### 🌓 나만의 테마

라이트 모드와 다크 모드를 지원하여 언제 어디서나 편안하게 사용할 수 있습니다.

## 🛠 기술 스택

SubHub는 최신 기술로 안정적이고 빠른 사용자 경험을 제공합니다.

- **Framework**: React Native 0.81.4 + Expo 54.0.13
- **Language**: TypeScript 5.9.2 (strict mode)
- **UI/UX**: styled-components 6.1.19, React Navigation 7.x
- **Animation**: React Native Reanimated 3.x
- **OCR**: Cloudflare Workers AI (서버 기반 OCR)
- **Storage**: AsyncStorage 2.2.0 (로컬 데이터 저장)
- **State**: React Context API, React Query 5.x
- **Internationalization**: 한국어 지원

## 🚀 빠른 시작

### 개발 환경 설정

```bash
# 저장소 클론
git clone <repository-url>
cd SubHub

# 의존성 설치
npm install

# iOS 의존성 설치 (iOS 개발 시)
cd ios && pod install && cd ..

# 개발 서버 시작
npm start
```

### 플랫폼별 실행

```bash
# iOS 시뮬레이터에서 실행
npm run ios

# Android 에뮬레이터에서 실행
npm run android

# 웹 브라우저에서 실행 (제한적 지원)
npm run web
```

## � 프서로젝트 구조

```
SubHub/
├── assets/          # 정적 리소스 (이미지, 폰트)
├── components/      # 재사용 가능한 UI 컴포넌트
├── context/         # React Context (테마 등)
├── hooks/           # 커스텀 훅
├── locales/         # 다국어 지원 (한국어)
├── navigations/     # 네비게이션 설정
├── screens/         # 화면 컴포넌트
├── services/        # 비즈니스 로직 (구독, 알림 등)
├── types/           # TypeScript 타입 정의
├── utils/           # 유틸리티 함수
├── android/         # Android 네이티브 코드
└── ios/             # iOS 네이티브 코드
```

## 🎨 주요 기능 상세

### 구독 관리

- 구독 서비스 추가/수정/삭제
- 결제일 및 금액 추적
- 다음 결제일 자동 계산
- 월간/연간 총 지출 확인

### 텍스트 인식 (OCR)

- ML Kit을 활용한 텍스트 자동 인식
- 카메라 촬영 또는 갤러리 이미지 선택
- 한국어 및 영어 지원

### 알림 시스템

- 결제일 기반 알림 설정
- 커스터마이징 가능한 알림 시간
- 로컬 푸시 알림 (expo-notifications)

### 테마

- 라이트/다크 모드 지원
- 시스템 설정 자동 감지
- AsyncStorage를 통한 설정 저장

## 🤝 기여

버그 리포트나 기능 제안은 GitHub Issues를 통해 제출해주세요.

## 📄 라이선스

이 프로젝트는 MIT 라이선스를 따릅니다.
