# SubHub

> 흩어진 구독 서비스, 하나로 모아보세요

SubHub는 여러분의 모든 구독 서비스를 한눈에 관리할 수 있는 스마트한 모바일 앱입니다. Netflix, YouTube Premium, Spotify 등 매달 결제하는 서비스들을 잊지 않고 효율적으로 관리하세요.

## ✨ 핵심 기능

### 📱 간편한 구독 관리

구독 서비스를 추가하고, 결제일과 금액을 한눈에 확인하세요. 더 이상 어떤 서비스에 얼마를 쓰는지 헷갈리지 않습니다.

### 📷 스마트 캡처

카메라로 영수증을 찍으면 AI가 자동으로 정보를 인식합니다. 일일이 입력할 필요 없이 빠르게 구독을 등록하세요.

### 🔐 안전한 로그인

이메일 또는 Google 계정으로 간편하게 로그인하고, 여러 기기에서 동기화된 데이터를 확인하세요.

### 🔔 스마트 알림

결제일을 잊지 않도록 미리 알림을 받으세요. 알림 시간과 전송 시점을 자유롭게 설정할 수 있습니다.

### 🌓 나만의 테마

라이트 모드와 다크 모드를 지원하여 언제 어디서나 편안하게 사용할 수 있습니다.

## 🛠 기술 스택

SubHub는 최신 기술로 안정적이고 빠른 사용자 경험을 제공합니다.

- **Frontend**: React Native 0.81.4 + Expo 54.0.13
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **UI/UX**: styled-components, React Navigation
- **OCR**: Tesseract.js (한국어/영어 텍스트 인식)
- **State**: React Context API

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

### 환경 변수 설정

프로젝트 루트에 `.env.local` 파일을 생성하세요:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

자세한 설정 방법은 [환경 변수 가이드](docs/environment_setup.md)를 참조하세요.

## 📚 문서

프로젝트 설정 및 개발에 필요한 상세 가이드입니다:

- **[환경 변수 설정](docs/environment_setup.md)** - 필수 환경 변수 설정 방법
- **[Supabase 설정](docs/supabase_setup.md)** - 데이터베이스 및 인증 설정
- **[Supabase Storage 설정](docs/supabase_storage.md)** - 이미지 업로드를 위한 Storage 설정
- **[Google OAuth 설정](docs/google_oauth_setup.md)** - Google 로그인 연동 방법
- **[알림 기능 가이드](docs/notification_guide.md)** - 알림 설정 및 사용 방법
- **[Tesseract.js 설정](docs/tesseract_setup.md)** - OCR 텍스트 인식 설정 및 사용법
- **[프로젝트 구조](docs/project_structure.md)** - 코드 구조 및 아키텍처
- **[개발 가이드](docs/development_guide.md)** - 개발 환경 및 명령어
- **[문제 해결](docs/troubleshooting.md)** - 자주 발생하는 문제 해결 방법
- **[보안 가이드](SECURITY.md)** - 보안 검토 및 모범 사례

## 🤝 기여

버그 리포트나 기능 제안은 GitHub Issues를 통해 제출해주세요.

## 📄 라이선스

이 프로젝트는 MIT 라이선스를 따릅니다.
