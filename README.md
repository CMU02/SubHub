# SubHub

> 흩어진 구독 서비스, 하나로 모아보세요

SubHub는 여러분의 모든 구독 서비스를 한눈에 관리할 수 있는 스마트한 모바일 앱입니다. Netflix, YouTube Premium, Spotify 등 매달 결제하는 서비스들을 잊지 않고 효율적으로 관리하세요.

## ✨ 핵심 기능

### 📱 간편한 구독 관리

구독 서비스를 추가하고, 결제일과 금액을 한눈에 확인하세요. 더 이상 어떤 서비스에 얼마를 쓰는지 헷갈리지 않습니다.

### 📷 AI 스마트 캡처

카메라로 영수증이나 결제 화면을 촬영하면 서버의 AI가 자동으로 구독 정보를 인식합니다. 일일이 입력할 필요 없이 빠르게 구독을 등록하세요.

- 일주일마다 AI 촬영 횟수 자동 충전
- 광고 시청으로 추가 충전 가능

### 🔔 스마트 알림

결제일을 잊지 않도록 전날 오전 9시에 알림을 받으세요. 달력에서 이번 달에 남은 결제와 날짜별 결제를 확인할 수 있습니다.

### 🌓 나만의 테마

라이트 모드, 다크 모드, 시스템 설정 자동 감지를 지원하여 언제 어디서나 편안하게 사용할 수 있습니다.

### 🌍 다국어 지원

한국어, 영어, 일본어를 지원합니다.

### 📊 지출 대시보드

월간/연간 총 구독 지출을 확인하세요. 여러 통화(KRW, USD, EUR, JPY)로 결제하는 구독을 원화·달러·엔화 중 하나로 합쳐서 보여 줍니다.

## 🛠 기술 스택

- **Framework**: React Native 0.88.1 + Expo SDK 58 (58.0.26)
- **Language**: TypeScript 6.0.3 (strict mode, `server/`와 `web/`은 5.9)
- **React**: React 19.3.0 + React Compiler
- **UI/UX**: Uniwind (Tailwind CSS v4) + HeroUI Native, React Navigation 7.x
- **Animation**: React Native Reanimated 4.x
- **OCR**: Cloudflare Workers AI (`server/`의 `POST /api/ocr`)
- **Storage**: AsyncStorage 2.2.0 (로컬 데이터 저장)
- **State**: Zustand 5.x, TanStack Query 5.x, React Context API (테마·언어)
- **Ads**: Google Mobile Ads (홈 배너, 보상형 광고)
- **Notifications**: expo-notifications (로컬 푸시 알림)
- **Internationalization**: 한국어, 영어, 일본어 지원

## 🚀 빠른 시작

SubHub는 bun workspaces + Turborepo 기반 모노레포입니다.

### 개발 환경 설정

```bash
# 저장소 클론
git clone <repository-url>
cd SubHub

# 의존성 설치 (루트에서 한 번, lock 파일은 루트 bun.lock 하나)
bun install
```

### 루트 명령

```bash
# web·server 개발 서버 실행 (앱은 `cd app && bun run start`로 따로 실행)
bun run dev

# web·server 빌드 (앱은 EAS로 따로 빌드)
bun run build

# 전체 타입 검사
bun run typecheck
```

### 앱 실행

```bash
cd app

# 개발 서버 시작
bun run start

# iOS 시뮬레이터에서 실행
bun run ios

# Android 에뮬레이터에서 실행
bun run android
```

네이티브 폴더(`app/ios`, `app/android`)는 `expo prebuild`로 생성되며 git에서 제외됩니다.

## 📁 프로젝트 구조

```
SubHub/
├── app/             # @subhub/app - Expo(React Native) 모바일 앱
├── web/             # @subhub/web - Next.js 웹사이트
├── server/          # @subhub/server - Hono 기반 Cloudflare Workers API (OCR 등)
├── packages/
│   └── shared/      # @subhub/shared - 공용 타입(OCR 응답, 인기 서비스 목록), 빌드 없이 TS 소스 그대로 사용
├── docs/
│   └── adr/         # 스택별 설계 결정 기록 (common, app, server, web, shared)
├── package.json     # 워크스페이스, Turborepo 스크립트, bun 전역 설정
├── turbo.json       # Turborepo 파이프라인
└── bunfig.toml      # bun 설정 (hoisted linker)
```

### app/ 내부 구조

```
app/
├── assets/          # 정적 리소스 (이미지, 폰트)
├── components/      # 재사용 가능한 UI 컴포넌트
├── constants/       # 움직임 값, 저장소 키
├── context/         # React Context (테마, 다국어)
├── domain/          # 화면과 무관한 순수 계산 (결제일, 금액, 분석)과 테스트
├── hooks/           # 커스텀 훅 (구독, 환율, OCR 등)
├── locales/         # 다국어 지원 (ko, en, ja)
├── navigations/     # 네비게이션 설정
├── screens/         # 화면 컴포넌트
├── services/        # 비즈니스 로직 (환율, 알림, OCR API, 보상형 광고 등)
├── stores/          # Zustand 저장소 (AI 촬영 횟수, 설정, 알림 문구 등)
├── types/           # TypeScript 타입 정의
└── utils/           # 유틸리티 함수
```

## 🚢 배포

- **앱 (EAS)**: `app/` 폴더에서 `eas build`를 실행합니다. expo.dev의 GitHub 연동 빌드를 쓴다면 기준 폴더를 `app/`으로 설정하세요.
- **웹 (Cloudflare)**: `web/` 폴더에서 `bun run deploy`를 실행합니다. 정적 사이트로 빌드해 Worker `subhub-web`에 올립니다. 주소는 <https://subhub.cmu02-studio.com>입니다.
- **서버 (Cloudflare)**: `server/` 폴더에서 `bunx wrangler deploy`를 실행합니다. Worker 이름은 `subhub-server`입니다.

## 🎨 주요 기능 상세

### 구독 관리

- 구독 서비스 추가/수정/삭제
- 결제일 및 금액 추적
- 다음 결제일 자동 계산
- 커스텀 아이콘 및 색상 설정
- 카테고리별 분류

### AI OCR (서버 기반)

- Cloudflare Workers AI로 서비스 이름, 금액, 결제 주기, 결제일을 자동 인식
- 기본 모델이 실패하면 다른 모델로 한 번 더 분석
- 사진과 분석 결과는 서버에 저장하지 않음
- 카메라 촬영 또는 갤러리 이미지 선택
- 한국어, 영어, 일본어 지원
- 일주일마다 자동 충전 (3회)
- 광고 시청으로 추가 충전 (일일 3회 제한)

### 결제 예정 알림

- 월별 결제 달력과 남은 결제 목록
- 결제일 하루 전 오전 9시 로컬 푸시 알림
- 알림 활성화/비활성화 설정

### 지출 대시보드

- 월간/연간 총 지출 확인
- 환율 변환 (구독 요금은 KRW, USD, EUR, JPY, 합계는 KRW, USD, JPY)
- 구독별 지출 비율 시각화

### 테마 설정

- 라이트/다크/시스템 모드 지원
- AsyncStorage를 통한 설정 저장

## 🤝 기여

버그 리포트나 기능 제안은 GitHub Issues를 통해 제출해주세요.
