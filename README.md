# SubHub

> 흩어진 구독 서비스, 하나로 모아보세요

SubHub는 여러분의 모든 구독 서비스를 한눈에 관리할 수 있는 스마트한 모바일 앱입니다. Netflix, YouTube Premium, Spotify 등 매달 결제하는 서비스들을 잊지 않고 효율적으로 관리하세요.

## ✨ 핵심 기능

### 📱 간편한 구독 관리

구독 서비스를 추가하고, 결제일과 금액을 한눈에 확인하세요. 더 이상 어떤 서비스에 얼마를 쓰는지 헷갈리지 않습니다.

### 📷 AI 스마트 캡처

카메라로 영수증이나 결제 화면을 촬영하면 OpenAI 기반 서버 OCR이 자동으로 구독 정보를 인식합니다. 일일이 입력할 필요 없이 빠르게 구독을 등록하세요.

- 일주일마다 AI 촬영 횟수 자동 충전
- 광고 시청으로 추가 충전 가능

### 🔔 스마트 알림

결제일을 잊지 않도록 미리 알림을 받으세요. 7일 이내 결제 예정인 구독을 한눈에 확인할 수 있습니다.

### 🌓 나만의 테마

라이트 모드, 다크 모드, 시스템 설정 자동 감지를 지원하여 언제 어디서나 편안하게 사용할 수 있습니다.

### 🌍 다국어 지원

한국어, 영어, 일본어를 지원합니다.

### � 지출 대시보드

월간/연간 총 구독 지출을 확인하고, 다양한 통화(KRW, USD, EUR, JPY)로 환산하여 볼 수 있습니다.

## 🛠 기술 스택

- **Framework**: React Native 0.81.5 + Expo 54.0.30
- **Language**: TypeScript 5.9.2 (strict mode)
- **React**: React 19.1.0 + React Compiler
- **UI/UX**: styled-components 6.1.19, React Navigation 7.x
- **Animation**: React Native Reanimated 4.x
- **OCR**: OpenAI Vision API (Cloudflare Workers 서버 기반)
- **Storage**: AsyncStorage 2.2.0 (로컬 데이터 저장)
- **State**: React Context API, TanStack Query 5.x
- **Ads**: Google Mobile Ads (보상형 광고)
- **Notifications**: expo-notifications (로컬 푸시 알림)
- **Internationalization**: 한국어, 영어, 일본어 지원

## 🚀 빠른 시작

### 개발 환경 설정

```bash
# 저장소 클론
git clone <repository-url>
cd SubHub

# 의존성 설치
bun install

# iOS 의존성 설치 (iOS 개발 시)
cd ios && pod install && cd ..

# 개발 서버 시작
bun start
```

### 플랫폼별 실행

```bash
# iOS 시뮬레이터에서 실행
bun run ios

# Android 에뮬레이터에서 실행
bun run android

# 웹 브라우저에서 실행 (제한적 지원)
bun run web
```

## 📁 프로젝트 구조

```
SubHub/
├── assets/          # 정적 리소스 (이미지, 폰트)
├── components/      # 재사용 가능한 UI 컴포넌트
│   ├── camera-capture/  # 카메라 촬영 관련
│   ├── form-components/ # 폼 입력 컴포넌트
│   └── home/            # 홈 화면 컴포넌트
├── context/         # React Context (테마, AI 촬영, 다국어 등)
├── hooks/           # 커스텀 훅 (구독, 환율, OCR 등)
├── locales/         # 다국어 지원 (ko, en, ja)
├── navigations/     # 네비게이션 설정
├── screens/         # 화면 컴포넌트
│   ├── add-subscription/  # 구독 추가
│   ├── home/              # 홈 화면
│   ├── settings/          # 설정
│   ├── sub-detail/        # 구독 상세
│   └── upcoming-payments/ # 결제 예정
├── services/        # 비즈니스 로직
│   ├── exchangeRateService.ts  # 환율 서비스
│   ├── notificationService.ts  # 알림 서비스
│   ├── ocrApiService.ts        # OCR API 서비스
│   ├── rewardedAdService.ts    # 보상형 광고 서비스
│   ├── storageCache.ts         # 스토리지 캐시
│   └── subscriptionService.ts  # 구독 관리 서비스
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
- 커스텀 아이콘 및 색상 설정
- 카테고리별 분류

### AI OCR (서버 기반)

- OpenAI Vision API를 활용한 텍스트 자동 인식
- Cloudflare Workers를 통한 서버 기반 처리
- 카메라 촬영 또는 갤러리 이미지 선택
- 한국어, 영어, 일본어 지원
- 일주일마다 자동 충전 (3회)
- 광고 시청으로 추가 충전 (일일 3회 제한)

### 결제 예정 알림

- 7일 이내 결제 예정 구독 목록
- 결제일 기반 로컬 푸시 알림
- 알림 활성화/비활성화 설정

### 지출 대시보드

- 월간/연간 총 지출 확인
- 실시간 환율 변환 (KRW, USD, EUR, JPY)
- 구독별 지출 비율 시각화

### 테마 설정

- 라이트/다크/시스템 모드 지원
- AsyncStorage를 통한 설정 저장

## 🤝 기여

버그 리포트나 기능 제안은 GitHub Issues를 통해 제출해주세요.

## 📄 라이선스

이 프로젝트는 MIT 라이선스를 따릅니다.
