# 디자인 문서

## 개요

이 문서는 SubHub 애플리케이션에 expo-localization을 사용한 다국어 지원 시스템의 설계를 정의합니다. 시스템은 영어, 한국어, 일본어 3개 언어를 지원하며, 기기 언어 자동 감지와 수동 언어 전환 기능을 제공합니다.

## 아키텍처

### 전체 구조

```
App.tsx
  └── LocalizationProvider (새로 추가)
      └── ThemeProvider (기존)
          └── ToastProvider (기존)
              └── AuthProvider (기존)
                  └── AppNaviContainer
```

### 핵심 컴포넌트

1. **LocalizationProvider**: 다국어 컨텍스트 제공자
2. **Translation Resources**: JSON 기반 번역 리소스 파일
3. **useTranslation Hook**: 번역 문자열 접근을 위한 커스텀 훅
4. **Language Selector**: 설정 화면의 언어 선택 UI

## 컴포넌트 및 인터페이스

### 1. LocalizationProvider

**위치**: `context/LocalizationProvider.tsx`

**책임**:

- 기기 언어 감지 및 초기 언어 설정
- 언어 변경 관리
- AsyncStorage를 통한 언어 기본 설정 영속화
- 번역 리소스 로딩 및 제공

**인터페이스**:

```typescript
interface LocalizationContextProps {
  locale: string; // 'en', 'ko', 'ja'
  t: (key: string, params?: Record<string, string>) => string;
  changeLanguage: (locale: string) => Promise<void>;
  isLoading: boolean;
}
```

**주요 기능**:

- `getLocales()`: expo-localization을 사용하여 기기 언어 감지
- `changeLanguage()`: 언어 변경 및 AsyncStorage 저장
- `t()`: 번역 키를 받아 현재 언어의 번역 문자열 반환 (플레이스홀더 지원)

### 2. Translation Resources

**위치**: `locales/` 디렉토리

**파일 구조**:

```
locales/
  ├── en.json
  ├── ko.json
  ├── ja.json
  └── index.ts
```

**JSON 구조**:

```json
{
  "common": {
    "ok": "...",
    "cancel": "...",
    "save": "...",
    "edit": "...",
    "delete": "...",
    "back": "...",
    "error": "...",
    "success": "...",
    "appName": "SubHub"
  },
  "auth": {
    "loginScreen": {
      "welcome": "...",
      "googleSignIn": "...",
      "tos": "...",
      "privacyPolicy": "..."
    }
  },
  "dashboard": {
    "title": "...",
    "totalCost": "...",
    "nextPayment": "...",
    "addSubscriptionButton": "...",
    "emptyState": "..."
  },
  "addSubscription": {
    "title": "...",
    "scanButton": "...",
    "uploadButton": "...",
    "manualButton": "...",
    "ocrScanning": "...",
    "ocrSuccess": "...",
    "ocrFailure": "..."
  },
  "permissions": {
    "cameraTitle": "...",
    "cameraBody": "...",
    "galleryTitle": "...",
    "galleryBody": "...",
    "goToSettings": "..."
  },
  "settings": {
    "title": "...",
    "language": "...",
    "currency": "...",
    "notifications": "...",
    "logout": "...",
    "deleteAccount": "..."
  },
  "subscriptionDetails": {
    "serviceName": "...",
    "paymentAmount": "...",
    "billingCycle": "...",
    "billingDate": "...",
    "cycleOptions": {
      "monthly": "...",
      "yearly": "...",
      "weekly": "..."
    }
  }
}
```

### 3. useTranslation Hook

**위치**: `hooks/useTranslation.ts`

**인터페이스**:

```typescript
interface UseTranslationReturn {
  t: (key: string, params?: Record<string, string>) => string;
  locale: string;
  changeLanguage: (locale: string) => Promise<void>;
}
```

**사용 예시**:

```typescript
const { t } = useTranslation();
const welcomeText = t("auth.loginScreen.welcome");
const totalCost = t("dashboard.totalCost", { amount: "₩15,000" });
```

### 4. Language Selector Component

**위치**: `components/LanguageSelector.tsx`

**기능**:

- 현재 선택된 언어 표시
- 언어 선택 드롭다운 또는 모달
- 언어 변경 시 즉시 UI 업데이트

**UI 구조**:

```
┌─────────────────────────────┐
│ Language / 언어 / 言語       │
├─────────────────────────────┤
│ ○ English                   │
│ ● 한국어                     │
│ ○ 日本語                     │
└─────────────────────────────┘
```

## 데이터 모델

### LocalePreference (AsyncStorage)

**키**: `@subhub_locale_preference`

**값**: `"en" | "ko" | "ja"`

**저장 시점**:

- 사용자가 언어를 수동으로 변경할 때
- 앱 최초 실행 시 기기 언어 감지 후

### Translation Object

```typescript
interface TranslationObject {
  [key: string]: string | TranslationObject;
}

interface Translations {
  en: TranslationObject;
  ko: TranslationObject;
  ja: TranslationObject;
}
```

## 에러 처리

### 1. 번역 키 누락

**시나리오**: 요청한 번역 키가 현재 언어 리소스에 없는 경우

**처리 방법**:

1. 영어 번역으로 폴백
2. 영어에도 없으면 키 자체를 반환
3. 개발 모드에서 콘솔 경고 출력

```typescript
function getTranslation(key: string, locale: string): string {
  const translation = translations[locale]?.[key];
  if (!translation) {
    console.warn(`Translation missing: ${key} for locale ${locale}`);
    return translations["en"]?.[key] || key;
  }
  return translation;
}
```

### 2. 지원하지 않는 언어

**시나리오**: 기기 언어가 en, ko, ja가 아닌 경우

**처리 방법**:

- 영어를 기본 언어로 설정
- 사용자는 설정에서 언어 변경 가능

### 3. AsyncStorage 오류

**시나리오**: 언어 기본 설정 저장/로드 실패

**처리 방법**:

- 오류 로깅
- 기기 언어 또는 영어로 폴백
- 앱 기능은 정상 작동 (언어 설정만 영속화되지 않음)

## 테스트 전략

### 1. 단위 테스트

**대상**:

- `t()` 함수의 번역 키 조회
- 플레이스홀더 치환 로직
- 폴백 메커니즘
- 언어 변경 함수

**도구**: Jest, React Native Testing Library

**테스트 케이스**:

```typescript
describe("useTranslation", () => {
  it("should return correct translation for given key", () => {
    const { t } = useTranslation();
    expect(t("common.ok")).toBe("OK");
  });

  it("should interpolate placeholders", () => {
    const { t } = useTranslation();
    expect(t("dashboard.totalCost", { amount: "₩10,000" })).toBe(
      "Monthly Total: ₩10,000"
    );
  });

  it("should fallback to English when key is missing", () => {
    const { t } = useTranslation();
    // ko.json에 없는 키
    expect(t("missing.key")).toBe(translations.en["missing.key"]);
  });
});
```

### 2. 통합 테스트

**대상**:

- LocalizationProvider와 하위 컴포넌트 통합
- 언어 변경 시 전체 UI 업데이트
- AsyncStorage 영속화

**테스트 케이스**:

```typescript
describe("LocalizationProvider Integration", () => {
  it("should update all UI text when language changes", async () => {
    const { getByText, changeLanguage } = renderWithProviders(<App />);

    await changeLanguage("ko");
    expect(getByText("내 구독")).toBeTruthy();

    await changeLanguage("en");
    expect(getByText("My Subscriptions")).toBeTruthy();
  });
});
```

### 3. 번역 리소스 검증

**목적**: 모든 언어 파일이 동일한 키 구조를 가지는지 확인

**구현**:

```typescript
describe("Translation Resources", () => {
  it("should have identical keys across all languages", () => {
    const enKeys = getAllKeys(translations.en);
    const koKeys = getAllKeys(translations.ko);
    const jaKeys = getAllKeys(translations.ja);

    expect(koKeys).toEqual(enKeys);
    expect(jaKeys).toEqual(enKeys);
  });
});
```

## 성능 고려사항

### 1. 번역 리소스 로딩

**전략**: 앱 시작 시 모든 번역 리소스를 메모리에 로드

- JSON 파일 크기가 작아 성능 영향 미미
- 런타임 파일 I/O 없음

### 2. 언어 변경 최적화

**전략**: Context API를 사용하여 언어 변경 시 필요한 컴포넌트만 리렌더링

- `React.memo`를 사용하여 불필요한 리렌더링 방지
- 번역 문자열 캐싱 (필요 시)

### 3. 플레이스홀더 치환

**전략**: 정규식 기반 간단한 문자열 치환

- 복잡한 포맷팅은 별도 유틸리티 함수 사용
- 성능 영향 최소화

## 구현 순서

1. **번역 리소스 파일 생성** (en.json, ko.json, ja.json)
2. **LocalizationProvider 구현**
3. **useTranslation 훅 구현**
4. **기존 화면에 번역 적용**
   - LoginScreen
   - Home
   - Settings
   - AddSubscription
   - ChooseSubscriptionSource
   - CameraCapture
5. **LanguageSelector 컴포넌트 구현**
6. **Settings 화면에 언어 선택 추가**
7. **테스트 작성 및 검증**

## 마이그레이션 가이드

### 기존 하드코딩된 텍스트 변경

**Before**:

```typescript
<Text>My Subscriptions</Text>
```

**After**:

```typescript
const { t } = useTranslation();
<Text>{t("dashboard.title")}</Text>;
```

### 동적 텍스트 처리

**Before**:

```typescript
<Text>Monthly Total: {amount}</Text>
```

**After**:

```typescript
const { t } = useTranslation();
<Text>{t("dashboard.totalCost", { amount })}</Text>;
```

## 향후 확장 가능성

1. **추가 언어 지원**: 새로운 JSON 파일 추가만으로 언어 확장 가능
2. **RTL 언어 지원**: 아랍어 등 RTL 언어 추가 시 레이아웃 조정 필요
3. **번역 관리 도구**: Crowdin, Lokalise 등 번역 관리 플랫폼 통합
4. **동적 번역 로딩**: 필요 시 서버에서 번역 리소스 다운로드
5. **복수형 처리**: i18next 등 고급 라이브러리로 마이그레이션 고려
